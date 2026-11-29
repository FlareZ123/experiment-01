"""Fetch the public Players Club result JSON for Aichi 2026 event 981404.

The endpoint is official and returns placements plus public deck IDs. This script
preserves only public result fields needed for source recovery; it does not claim
that the deck pages have been fetched or that a registered deck is authenticated.
"""
from __future__ import annotations

import hashlib
import json
import os
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode

BASE_URL = "https://players.pokemon-card.com"
EVENT_ID = 981404
RETRY_STATUSES = frozenset({403, 429, 500, 502, 503, 504})
RETRY_DELAYS_SECONDS = (2.0, 4.0, 8.0)
OUT = Path(__file__).resolve().parents[1] / "results/aichi-2026/official-event-981404-api"


def result_url(event_id: int = EVENT_ID) -> str:
    query = urlencode({"event_holding_id": event_id, "offset": 0, "per_page": 64})
    return f"{BASE_URL}/event_result_detail_search?{query}"


def normalize_payload(payload: dict, *, retrieved_at: str) -> dict:
    code = payload.get("code")
    if code not in (200, "200"):
        raise ValueError(f"Unexpected Players Club API code: {code!r}")

    event = payload.get("event") or {}
    raw_results = payload.get("results") or []
    if not isinstance(raw_results, list):
        raise ValueError("Players Club API results is not a list")

    results = []
    for row in raw_results:
        deck_id = row.get("deck_id") or None
        rank_raw = row.get("rank", 0)
        try:
            rank = int(rank_raw)
        except (TypeError, ValueError):
            rank = 0
        results.append({
            "rank": rank,
            "player_name": row.get("name") or "",
            "area": row.get("area") or "",
            "deck_id": deck_id,
            "deck_url": (
                f"https://www.pokemon-card.com/deck/confirm.html/deckID/{deck_id}"
                if deck_id else None
            ),
        })
    results.sort(key=lambda item: (item["rank"] == 0, item["rank"], item["player_name"]))

    public_payload = {
        "code": code,
        "event": event,
        "results": [
            {
                "rank": row["rank"],
                "name": row["player_name"],
                "area": row["area"],
                "deck_id": row["deck_id"],
            }
            for row in results
        ],
    }
    public_bytes = (json.dumps(public_payload, ensure_ascii=False, sort_keys=True) + "\n").encode("utf-8")

    return {
        "source_url": result_url(),
        "event_id": EVENT_ID,
        "retrieved_at": retrieved_at,
        "http_status": 200,
        "api_code": code,
        "event_metadata": event,
        "result_count": len(results),
        "deck_id_count": sum(bool(row["deck_id"]) for row in results),
        "results": results,
        "public_payload_sha256": hashlib.sha256(public_bytes).hexdigest(),
        "personal_player_ids_omitted": True,
        "official_public_result_rows": True,
        "deck_page_contents_fetched": False,
        "registered_deck_contents_verified": False,
        "status": "official-public-result-api-deck-ids-unverified",
    }


def fetch_payload(session, event_id: int = EVENT_ID, *, sleep=time.sleep) -> dict:
    query = urlencode({"event_holding_id": event_id, "offset": 0, "per_page": 64})
    url = f"{BASE_URL}/event_result_detail_search?{query}"
    response = session.get(url)
    for delay in RETRY_DELAYS_SECONDS:
        if response.status_code not in RETRY_STATUSES:
            break
        sleep(delay)
        response = session.get(url)
    if response.status_code == 404:
        raise RuntimeError(f"Players Club has no published results for event {event_id}")
    if response.status_code >= 400:
        raise RuntimeError(
            f"Players Club result API returned HTTP {response.status_code} for event {event_id}"
        )
    return response.json()


def atomic_write(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, mode="wb", delete=False) as stream:
        try:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
            temporary = stream.name
        except BaseException:
            Path(stream.name).unlink(missing_ok=True)
            raise
    os.replace(temporary, path)


def run() -> dict:
    from curl_cffi import requests as cffi_requests

    session = cffi_requests.Session(impersonate="chrome", timeout=30.0)
    try:
        payload = fetch_payload(session)
    finally:
        session.close()

    retrieved_at = datetime.now(timezone.utc).isoformat()
    manifest = normalize_payload(payload, retrieved_at=retrieved_at)
    public_payload = {
        "code": manifest["api_code"],
        "event": manifest["event_metadata"],
        "results": [
            {
                "rank": row["rank"],
                "name": row["player_name"],
                "area": row["area"],
                "deck_id": row["deck_id"],
            }
            for row in manifest["results"]
        ],
    }
    atomic_write(
        OUT / "payload.json",
        (json.dumps(public_payload, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
    )
    atomic_write(
        OUT / "manifest.json",
        (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
    )
    print(json.dumps({
        "event_id": manifest["event_id"],
        "event_metadata": manifest["event_metadata"],
        "result_count": manifest["result_count"],
        "deck_id_count": manifest["deck_id_count"],
        "status": manifest["status"],
    }, ensure_ascii=False))
    return manifest


if __name__ == "__main__":
    run()
