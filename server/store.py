"""SQLite storage for shuffled decks and the edition counter."""

import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone

from . import cards

DECK_TTL_SECONDS = 7 * 24 * 60 * 60
MAX_DECKS = 20_000
SCHEMA_VERSION = 1

_SCHEMA = """
CREATE TABLE decks (
    id TEXT PRIMARY KEY,
    card_ids TEXT NOT NULL,
    next_index INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL
);
CREATE INDEX decks_expires_at ON decks (expires_at);

CREATE TABLE edition (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    counter INTEGER NOT NULL,
    epoch TEXT
);
INSERT INTO edition (id, counter, epoch) VALUES (1, 0, NULL);
"""


def format_epoch(moment=None):
    moment = moment or datetime.now(timezone.utc)
    return moment.strftime("%Y-%m-%dT%H:%M:%SZ")


class Store:
    def __init__(self, path, clock=time.time, max_decks=MAX_DECKS):
        self._clock = clock
        self._max_decks = max_decks
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(path, isolation_level=None, check_same_thread=False)
        self._migrate()

    def close(self):
        with self._lock:
            self._conn.close()

    @contextmanager
    def _transaction(self):
        with self._lock:
            self._conn.execute("BEGIN IMMEDIATE")
            try:
                yield self._conn
            except BaseException:
                self._conn.execute("ROLLBACK")
                raise
            self._conn.execute("COMMIT")

    def _migrate(self):
        with self._transaction() as db:
            version = db.execute("PRAGMA user_version").fetchone()[0]
            if version == 0:
                for statement in _SCHEMA.strip().split(";\n"):
                    db.execute(statement)
                db.execute(f"PRAGMA user_version = {SCHEMA_VERSION}")
            elif version != SCHEMA_VERSION:
                raise RuntimeError(f"Unknown database schema version {version}")

    def ping(self):
        with self._lock:
            self._conn.execute("SELECT 1").fetchone()

    def create_deck(self):
        deck_id = str(uuid.uuid4())
        first_id, *remaining = cards.shuffled_ids()
        now = int(self._clock())
        with self._transaction() as db:
            db.execute("DELETE FROM decks WHERE expires_at <= ?", (now,))
            # Past the cap, the oldest decks make room. Their owners get a fresh
            # shuffle on their next draw.
            db.execute(
                "DELETE FROM decks WHERE id IN"
                " (SELECT id FROM decks ORDER BY expires_at DESC LIMIT -1 OFFSET ?)",
                (self._max_decks - 1,),
            )
            db.execute(
                "INSERT INTO decks (id, card_ids, expires_at) VALUES (?, ?, ?)",
                (deck_id, ",".join(map(str, remaining)), now + DECK_TTL_SECONDS),
            )
        return {"deckId": deck_id, "card": cards.get_card(first_id)}

    def draw(self, deck_id):
        now = int(self._clock())
        with self._transaction() as db:
            row = db.execute(
                "SELECT card_ids, next_index FROM decks WHERE id = ? AND expires_at > ?",
                (deck_id, now),
            ).fetchone()
            if row is None:
                return {"exhausted": True}
            card_ids = [int(value) for value in row[0].split(",") if value]
            index = row[1]
            if index + 1 >= len(card_ids):
                db.execute("DELETE FROM decks WHERE id = ?", (deck_id,))
            else:
                db.execute("UPDATE decks SET next_index = ? WHERE id = ?", (index + 1, deck_id))
        if index >= len(card_ids):
            return {"exhausted": True}
        card = cards.get_card(card_ids[index])
        return {"card": card} if card else {"exhausted": True}

    def deck_count(self):
        with self._lock:
            return self._conn.execute("SELECT COUNT(*) FROM decks").fetchone()[0]

    def edition_epoch(self):
        with self._transaction() as db:
            return self._ensure_epoch(db)

    def next_edition(self):
        with self._transaction() as db:
            epoch = self._ensure_epoch(db)
            db.execute("UPDATE edition SET counter = counter + 1 WHERE id = 1")
            counter = db.execute("SELECT counter FROM edition WHERE id = 1").fetchone()[0]
        return {"editionNumber": counter, "editionEpoch": epoch}

    def set_edition(self, counter, epoch):
        """Replace the counter and epoch, returning the previous pair."""
        with self._transaction() as db:
            previous = db.execute("SELECT counter, epoch FROM edition WHERE id = 1").fetchone()
            db.execute("UPDATE edition SET counter = ?, epoch = ? WHERE id = 1", (counter, epoch))
        return previous

    @staticmethod
    def _ensure_epoch(db):
        epoch = db.execute("SELECT epoch FROM edition WHERE id = 1").fetchone()[0]
        if not epoch:
            epoch = format_epoch()
            db.execute("UPDATE edition SET epoch = ? WHERE id = 1", (epoch,))
        return epoch
