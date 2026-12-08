"""HTTP routes for the API, served with the standard library's threading server."""

import json
import logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from . import cards
from .limits import client_key

log = logging.getLogger(__name__)

MAX_BODY_BYTES = 1024


class Api:
    """What the routes work with: the store, and the limiter for new edition numbers."""

    def __init__(self, store, edition_limiter=None):
        self.store = store
        self.edition_limiter = edition_limiter


class Response:
    def __init__(self, status, payload, headers=None):
        self.status = status
        self.payload = payload
        self.headers = headers or {}


def _error(status, message, headers=None):
    return Response(status, {"error": message}, headers)


def _parse_object(body):
    """Decode a JSON body; anything that isn't a JSON object reads as empty."""
    if not body:
        return {}
    try:
        data = json.loads(body)
    except (UnicodeDecodeError, ValueError):
        return None
    return data if isinstance(data, dict) else {}


def _create_deck(api, _method, _body, _client):
    return Response(200, api.store.create_deck())


def _draw(api, _method, body, _client):
    data = _parse_object(body)
    if data is None:
        return _error(400, "Invalid JSON")
    if data.get("allowRedraws"):
        return Response(200, {"card": cards.random_card()})
    deck_id = data.get("deckId")
    if not isinstance(deck_id, str) or not deck_id:
        return _error(400, "Missing deckId")
    return Response(200, api.store.draw(deck_id))


def _edition_number(api, method, _body, client):
    if method == "GET":
        return Response(200, {"editionEpoch": api.store.edition_epoch()})
    if api.edition_limiter:
        wait = api.edition_limiter.check(client_key(client))
        if wait:
            return _error(429, "Too many requests", {"Retry-After": str(wait)})
    return Response(200, api.store.next_edition())


def _health(api, _method, _body, _client):
    api.store.ping()
    return Response(200, {"status": "ok"})


ROUTES = {
    "/api/deck": (("POST",), _create_deck, "Failed to create deck"),
    "/api/deck/draw": (("POST",), _draw, "Failed to draw card"),
    "/api/edition-number": (("GET", "POST"), _edition_number, "Failed to allocate edition number"),
    "/api/health": (("GET",), _health, "Unhealthy"),
}


def handle(api, method, path, body=b"", client=""):
    route = ROUTES.get(urlsplit(path).path.rstrip("/") or "/")
    if route is None:
        return _error(404, "Not found")
    methods, handler, failure = route
    if method not in methods:
        return _error(405, "Method not allowed", {"Allow": ", ".join(methods)})
    try:
        return handler(api, method, body, client)
    except Exception:
        log.exception("%s %s failed", method, path)
        return _error(500, failure)


class RequestHandler(BaseHTTPRequestHandler):
    api = None  # set by make_server
    timeout = 15

    def version_string(self):
        return "api"

    def log_request(self, code="-", size="-"):
        pass  # Caddy keeps the access log

    def _client(self):
        # Only Caddy reaches the app, and it sets X-Forwarded-For to the visitor's address.
        forwarded = self.headers.get("X-Forwarded-For", "").split(",")[-1].strip()
        return forwarded or self.client_address[0]

    def _handle(self, method, body=b""):
        self._respond(handle(self.api, method, self.path, body, self._client()))

    def do_GET(self):
        self._handle("GET")

    def do_POST(self):
        if "chunked" in self.headers.get("Transfer-Encoding", "").lower():
            return self._respond(_error(411, "Content-Length required"))
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return self._respond(_error(400, "Invalid Content-Length"))
        if length < 0:
            return self._respond(_error(400, "Invalid Content-Length"))
        if length > MAX_BODY_BYTES:
            return self._respond(_error(413, "Request body too large"))
        body = self.rfile.read(length) if length else b""
        self._handle("POST", body)

    def _method_not_allowed(self):
        self._handle(self.command)

    do_PUT = do_PATCH = do_DELETE = do_HEAD = do_OPTIONS = _method_not_allowed

    def _respond(self, response):
        data = json.dumps(response.payload).encode("utf-8")
        self.send_response(response.status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for name, value in response.headers.items():
            self.send_header(name, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)


def make_server(api, host, port):
    handler = type("BoundRequestHandler", (RequestHandler,), {"api": api})
    server = ThreadingHTTPServer((host, port), handler)
    server.daemon_threads = True
    return server
