"""The card list, read once from cards.json."""

import json
import random
from pathlib import Path

CARDS = json.loads((Path(__file__).parent / "cards.json").read_text(encoding="utf-8"))
_CARDS_BY_ID = {card["id"]: card for card in CARDS}


def get_card(card_id):
    return _CARDS_BY_ID.get(card_id)


def random_card():
    return random.choice(CARDS)


def shuffled_ids():
    ids = [card["id"] for card in CARDS]
    random.shuffle(ids)
    return ids
