import unittest

from scripts.aichi_official_event_api import (
    EVENT_ID,
    fetch_payload,
    normalize_payload,
    result_url,
)


class FakeResponse:
    def __init__(self, status_code, payload=None):
        self.status_code = status_code
        self._payload = payload or {}

    def json(self):
        return self._payload


class FakeSession:
    def __init__(self, responses):
        self.responses = list(responses)
        self.urls = []

    def get(self, url):
        self.urls.append(url)
        return self.responses.pop(0)


class AichiOfficialEventAPITest(unittest.TestCase):
    def test_fixed_public_result_url(self):
        self.assertEqual(EVENT_ID, 981404)
        self.assertEqual(
            result_url(),
            "https://players.pokemon-card.com/event_result_detail_search"
            "?event_holding_id=981404&offset=0&per_page=64",
        )

    def test_normalize_preserves_rank_name_and_public_deck_id(self):
        payload = {
            "code": 200,
            "event": {"event_title": "Champions League 2026 Aichi"},
            "results": [
                {"rank": "28", "name": "Jo Kato", "area": "Aichi",
                 "deck_id": "abcde-FGHIJ-klmno", "player_id": "must-not-be-kept"},
                {"rank": 23, "name": "Yuki Ueno", "area": "Tokyo", "deck_id": None},
            ],
        }
        manifest = normalize_payload(payload, retrieved_at="2026-11-29T00:00:00+00:00")
        self.assertEqual([row["rank"] for row in manifest["results"]], [23, 28])
        self.assertEqual(manifest["results"][1]["deck_id"], "abcde-FGHIJ-klmno")
        self.assertEqual(
            manifest["results"][1]["deck_url"],
            "https://www.pokemon-card.com/deck/confirm.html/deckID/abcde-FGHIJ-klmno",
        )
        self.assertTrue(manifest["personal_player_ids_omitted"])
        self.assertFalse(manifest["registered_deck_contents_verified"])

    def test_fetch_retries_cloudflare_then_returns_json(self):
        payload = {"code": 200, "event": {}, "results": []}
        session = FakeSession([FakeResponse(403), FakeResponse(200, payload)])
        waits = []
        self.assertEqual(fetch_payload(session, sleep=waits.append), payload)
        self.assertEqual(waits, [2.0])
        self.assertEqual(len(session.urls), 2)

    def test_rejects_unexpected_api_code(self):
        with self.assertRaises(ValueError):
            normalize_payload({"code": 400, "event": {}, "results": []},
                              retrieved_at="2026-11-29T00:00:00+00:00")


if __name__ == "__main__":
    unittest.main()
