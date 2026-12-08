import http.client
import json
import threading
import unittest

from server import cards
from server.app import MAX_BODY_BYTES, Api, handle, make_server
from server.limits import RateLimiter
from server.store import Store


class RoutesTest(unittest.TestCase):
    def setUp(self):
        self.store = Store(":memory:")
        self.api = Api(self.store)

    def tearDown(self):
        self.store.close()

    def post(self, path, payload=None, raw=None):
        body = raw if raw is not None else json.dumps(payload or {}).encode()
        return handle(self.api, "POST", path, body)

    def test_unknown_paths_are_not_found(self):
        self.assertEqual(handle(self.api, "GET", "/api/nope").status, 404)

    def test_wrong_methods_are_rejected_with_the_allowed_ones(self):
        for path, allowed in [
            ("/api/deck", "POST"),
            ("/api/deck/draw", "POST"),
            ("/api/edition-number", "GET, POST"),
            ("/api/health", "GET"),
        ]:
            response = handle(self.api, "DELETE", path)
            self.assertEqual(response.status, 405)
            self.assertEqual(response.payload, {"error": "Method not allowed"})
            self.assertEqual(response.headers, {"Allow": allowed})

    def test_create_deck_returns_an_id_and_the_first_card(self):
        response = self.post("/api/deck")
        self.assertEqual(response.status, 200)
        self.assertIsInstance(response.payload["deckId"], str)
        self.assertIn(response.payload["card"], cards.CARDS)

    def test_draw_rejects_invalid_json(self):
        response = self.post("/api/deck/draw", raw=b"{not valid json}")
        self.assertEqual((response.status, response.payload), (400, {"error": "Invalid JSON"}))

    def test_draw_requires_a_deck_id_without_redraws(self):
        for payload in [{"allowRedraws": False}, {"deckId": 7}, {"deckId": ""}]:
            response = self.post("/api/deck/draw", payload)
            self.assertEqual((response.status, response.payload), (400, {"error": "Missing deckId"}))

    def test_draw_deals_from_the_deck(self):
        deck_id = self.post("/api/deck").payload["deckId"]
        response = self.post("/api/deck/draw", {"deckId": deck_id, "allowRedraws": False})
        self.assertEqual(response.status, 200)
        self.assertIn(response.payload["card"], cards.CARDS)

    def test_draw_with_redraws_needs_no_deck(self):
        response = self.post("/api/deck/draw", {"allowRedraws": True})
        self.assertIn(response.payload["card"], cards.CARDS)

    def test_draw_from_an_unknown_deck_is_exhausted(self):
        response = self.post("/api/deck/draw", {"deckId": "no-such-deck"})
        self.assertEqual((response.status, response.payload), (200, {"exhausted": True}))

    def test_edition_number_get_returns_the_epoch_and_post_allocates(self):
        epoch = handle(self.api, "GET", "/api/edition-number").payload
        allocated = self.post("/api/edition-number").payload
        self.assertEqual(allocated, {"editionNumber": 1, "editionEpoch": epoch["editionEpoch"]})

    def test_each_visitor_gets_a_limited_number_of_edition_numbers(self):
        self.api.edition_limiter = RateLimiter(2, 3600)
        allocate = lambda client: handle(self.api, "POST", "/api/edition-number", b"", client)
        self.assertEqual(allocate("203.0.113.7").status, 200)
        self.assertEqual(allocate("203.0.113.7").status, 200)
        limited = allocate("203.0.113.7")
        self.assertEqual((limited.status, limited.payload), (429, {"error": "Too many requests"}))
        self.assertEqual(limited.headers, {"Retry-After": "3600"})
        self.assertEqual(allocate("198.51.100.1").status, 200)
        self.assertEqual(self.post("/api/edition-number").status, 200)
        # Reading the epoch is never limited.
        self.assertEqual(handle(self.api, "GET", "/api/edition-number", b"", "203.0.113.7").status, 200)

    def test_limited_requests_use_up_no_numbers(self):
        self.api.edition_limiter = RateLimiter(1, 3600)
        handle(self.api, "POST", "/api/edition-number", b"", "203.0.113.7")
        handle(self.api, "POST", "/api/edition-number", b"", "203.0.113.7")
        self.assertEqual(self.post("/api/edition-number").payload["editionNumber"], 2)

    def test_storage_failures_return_500(self):
        self.store.close()
        with self.assertLogs("server.app", "ERROR"):
            response = self.post("/api/deck")
        self.assertEqual((response.status, response.payload), (500, {"error": "Failed to create deck"}))


class HttpTest(unittest.TestCase):
    """The same routes through a real socket: headers, bodies and limits."""

    def setUp(self):
        self.store = Store(":memory:")
        self.limiter = RateLimiter(1, 3600)
        self.server = make_server(Api(self.store, self.limiter), "127.0.0.1", 0)
        self.thread = threading.Thread(
            target=self.server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True
        )
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.store.close()

    def request(self, method, path, body=None, headers=None):
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request(method, path, body=body, headers=headers or {})
            response = connection.getresponse()
            return response, response.read()
        finally:
            connection.close()

    def test_responses_are_uncached_json(self):
        response, body = self.request("GET", "/api/health")
        self.assertEqual(response.status, 200)
        self.assertEqual(json.loads(body), {"status": "ok"})
        self.assertEqual(response.getheader("Content-Type"), "application/json")
        self.assertEqual(response.getheader("Cache-Control"), "no-store")
        self.assertEqual(response.getheader("Server"), "api")

    def test_a_deck_can_be_drawn_from_over_http(self):
        _, body = self.request("POST", "/api/deck")
        deck_id = json.loads(body)["deckId"]
        response, body = self.request(
            "POST", "/api/deck/draw?ignored=1", json.dumps({"deckId": deck_id}),
            {"Content-Type": "application/json"},
        )
        self.assertEqual(response.status, 200)
        self.assertIn(json.loads(body)["card"], cards.CARDS)

    def test_405_carries_an_allow_header(self):
        response, _ = self.request("PUT", "/api/deck")
        self.assertEqual(response.status, 405)
        self.assertEqual(response.getheader("Allow"), "POST")

    def test_the_limit_counts_the_forwarded_visitor_address(self):
        def allocate(forwarded=None):
            headers = {"X-Forwarded-For": forwarded} if forwarded else {}
            return self.request("POST", "/api/edition-number", headers=headers)[0]

        self.assertEqual(allocate("203.0.113.7").status, 200)
        limited = allocate("203.0.113.7")
        self.assertEqual(limited.status, 429)
        self.assertEqual(limited.getheader("Retry-After"), "3600")
        # Another visitor, and the last (proxy-set) entry of a list, count separately.
        self.assertEqual(allocate("198.51.100.1").status, 200)
        self.assertEqual(allocate("203.0.113.7, 192.0.2.44").status, 200)
        # Without the header, the socket address counts.
        self.assertEqual(allocate().status, 200)
        self.assertEqual(allocate().status, 429)

    def test_oversized_bodies_are_refused(self):
        response, _ = self.request("POST", "/api/deck/draw", b"x" * (MAX_BODY_BYTES + 1))
        self.assertEqual(response.status, 413)

    def test_chunked_bodies_are_refused(self):
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request("POST", "/api/deck/draw", body=iter([b"{}"]), encode_chunked=True)
            self.assertEqual(connection.getresponse().status, 411)
        finally:
            connection.close()


if __name__ == "__main__":
    unittest.main()
