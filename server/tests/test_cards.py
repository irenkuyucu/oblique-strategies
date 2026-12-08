import unittest

from server import cards

INTENTIONALLY_BLANK_CARD_IDS = {114}


class CardDataTest(unittest.TestCase):
    def test_ids_are_unique(self):
        ids = [card["id"] for card in cards.CARDS]
        self.assertEqual(len(set(ids)), len(ids))

    def test_ids_are_contiguous_from_1(self):
        ids = sorted(card["id"] for card in cards.CARDS)
        self.assertEqual(ids, list(range(1, len(ids) + 1)))

    def test_bodies_are_non_empty_except_allowed_blanks(self):
        for card in cards.CARDS:
            if not card["body"].strip():
                self.assertIn(card["id"], INTENTIONALLY_BLANK_CARD_IDS, f"card {card['id']} is blank")


class CardLogicTest(unittest.TestCase):
    def test_get_card_returns_the_matching_card(self):
        card = cards.get_card(13)
        self.assertEqual(card, {"id": 13, "body": "Bridges", "bullets": ["build", "burn"]})

    def test_get_card_returns_none_for_unknown_ids(self):
        self.assertIsNone(cards.get_card(-1))
        self.assertIsNone(cards.get_card(9999))

    def test_shuffled_ids_is_a_permutation_of_all_ids(self):
        expected = sorted(card["id"] for card in cards.CARDS)
        self.assertEqual(sorted(cards.shuffled_ids()), expected)

    def test_random_card_comes_from_the_deck(self):
        for _ in range(100):
            self.assertIn(cards.random_card(), cards.CARDS)


if __name__ == "__main__":
    unittest.main()
