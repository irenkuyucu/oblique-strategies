import os
import tempfile
import unittest

from server import cards
from server.store import DECK_TTL_SECONDS, Store


class FakeClock:
    def __init__(self, now=1_000_000):
        self.now = now

    def __call__(self):
        return self.now


class DeckTest(unittest.TestCase):
    def setUp(self):
        self.clock = FakeClock()
        self.store = Store(":memory:", clock=self.clock, max_decks=3)

    def tearDown(self):
        self.store.close()

    def draw_all(self, deck_id):
        drawn = []
        while True:
            result = self.store.draw(deck_id)
            if result.get("exhausted"):
                return drawn
            drawn.append(result["card"])

    def test_a_deck_deals_every_card_once_then_is_exhausted(self):
        created = self.store.create_deck()
        dealt = [created["card"]] + self.draw_all(created["deckId"])
        self.assertEqual(sorted(card["id"] for card in dealt), sorted(card["id"] for card in cards.CARDS))
        self.assertEqual(self.store.draw(created["deckId"]), {"exhausted": True})

    def test_a_deck_is_removed_when_its_last_card_is_drawn(self):
        deck_id = self.store.create_deck()["deckId"]
        for _ in range(len(cards.CARDS) - 2):
            self.store.draw(deck_id)
        self.assertEqual(self.store.deck_count(), 1)
        self.store.draw(deck_id)
        self.assertEqual(self.store.deck_count(), 0)

    def test_an_unknown_deck_is_exhausted(self):
        self.assertEqual(self.store.draw("no-such-deck"), {"exhausted": True})

    def test_an_expired_deck_is_exhausted(self):
        deck_id = self.store.create_deck()["deckId"]
        self.clock.now += DECK_TTL_SECONDS
        self.assertEqual(self.store.draw(deck_id), {"exhausted": True})

    def test_creating_a_deck_clears_expired_ones(self):
        self.store.create_deck()
        self.clock.now += DECK_TTL_SECONDS
        self.store.create_deck()
        self.assertEqual(self.store.deck_count(), 1)

    def test_past_the_cap_the_oldest_deck_makes_room(self):
        oldest = self.store.create_deck()["deckId"]
        for _ in range(3):
            self.clock.now += 1
            newest = self.store.create_deck()["deckId"]
        self.assertEqual(self.store.deck_count(), 3)
        self.assertEqual(self.store.draw(oldest), {"exhausted": True})
        self.assertIn("card", self.store.draw(newest))


class EditionTest(unittest.TestCase):
    def setUp(self):
        self.store = Store(":memory:")

    def tearDown(self):
        self.store.close()

    def test_the_epoch_is_set_once(self):
        epoch = self.store.edition_epoch()
        self.assertRegex(epoch, r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")
        self.assertEqual(self.store.edition_epoch(), epoch)

    def test_edition_numbers_count_up_from_1(self):
        first = self.store.next_edition()
        second = self.store.next_edition()
        self.assertEqual(first["editionNumber"], 1)
        self.assertEqual(second["editionNumber"], 2)
        self.assertEqual(second["editionEpoch"], self.store.edition_epoch())

    def test_set_edition_continues_from_the_given_values(self):
        previous = self.store.set_edition(41, "2025-01-31T12:00:00Z")
        self.assertEqual(previous, (0, None))
        self.assertEqual(
            self.store.next_edition(),
            {"editionNumber": 42, "editionEpoch": "2025-01-31T12:00:00Z"},
        )


class PersistenceTest(unittest.TestCase):
    def test_state_survives_reopening_the_database(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "test.sqlite3")
            store = Store(path)
            deck_id = store.create_deck()["deckId"]
            edition = store.next_edition()
            store.close()

            reopened = Store(path)
            self.assertIn("card", reopened.draw(deck_id))
            self.assertEqual(reopened.edition_epoch(), edition["editionEpoch"])
            self.assertEqual(reopened.next_edition()["editionNumber"], 2)
            reopened.close()


if __name__ == "__main__":
    unittest.main()
