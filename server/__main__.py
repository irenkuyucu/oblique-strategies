"""Run the API, or set the edition counter.

    python3 -m server                                  serve
    python3 -m server set-edition COUNTER EPOCH        replace the counter and epoch

Settings come from the environment: API_HOST (127.0.0.1), API_PORT (8711),
DATABASE_PATH (.data/dev.sqlite3) and EDITION_NUMBERS_PER_IP_PER_HOUR (5).
"""

import argparse
import logging
import os
import re
import sys
from pathlib import Path

from .app import Api, make_server
from .limits import RateLimiter
from .store import Store

EPOCH_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z")


def _open_store():
    path = Path(os.environ.get("DATABASE_PATH", ".data/dev.sqlite3"))
    path.parent.mkdir(parents=True, exist_ok=True)
    return Store(str(path))


def serve():
    host = os.environ.get("API_HOST", "127.0.0.1")
    port = int(os.environ.get("API_PORT", "8711"))
    per_hour = int(os.environ.get("EDITION_NUMBERS_PER_IP_PER_HOUR", "5"))
    store = _open_store()
    server = make_server(Api(store, RateLimiter(per_hour, 60 * 60)), host, port)
    logging.info("Listening on http://%s:%d", host, port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        store.close()


def set_edition(counter, epoch):
    if counter < 0:
        sys.exit("COUNTER must be 0 or more.")
    if not EPOCH_PATTERN.fullmatch(epoch):
        sys.exit("EPOCH must look like 2025-01-31T12:00:00Z.")
    store = _open_store()
    try:
        old_counter, old_epoch = store.set_edition(counter, epoch)
    finally:
        store.close()
    print(f"Edition counter: {old_counter} -> {counter}")
    print(f"Edition epoch:   {old_epoch} -> {epoch}")


def main():
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    parser = argparse.ArgumentParser(prog="python3 -m server")
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("serve", help="run the API (the default)")
    edition = commands.add_parser("set-edition", help="replace the edition counter and epoch")
    edition.add_argument("counter", type=int)
    edition.add_argument("epoch")
    args = parser.parse_args()

    if args.command == "set-edition":
        set_edition(args.counter, args.epoch)
    else:
        serve()


if __name__ == "__main__":
    main()
