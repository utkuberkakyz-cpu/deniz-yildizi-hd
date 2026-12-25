#!/usr/bin/env python3
"""
Locate official YouTube source URLs for Deniz Yildizi Season 1 (Episodes 1-10)
using yt-dlp metadata queries (no video download).
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any


def find_ytdlp() -> str:
    cmd = shutil.which("yt-dlp")
    if cmd:
        return cmd
    local_app = os.environ.get("LOCALAPPDATA", "")
    app_data = os.environ.get("APPDATA", "")
    candidates = [
        os.path.join(local_app, "Microsoft", "WinGet", "Links", "yt-dlp.exe"),
        *glob.glob(os.path.join(local_app, "Microsoft", "WinGet", "Packages", "yt-dlp.yt-dlp*", "yt-dlp.exe")),
        *glob.glob(os.path.join(app_data, "Python", "Python*", "Scripts", "yt-dlp.exe")),
        *glob.glob(os.path.join(local_app, "Programs", "Python", "Python*", "Scripts", "yt-dlp.exe")),
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError("yt-dlp not found. Run scripts/setup_tools.ps1 first.")


def run_ytdlp_json(ytdlp: str, args: list[str]) -> dict[str, Any]:
    proc = subprocess.run(
        [ytdlp, "--no-warnings", "--dump-single-json", *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    if proc.returncode != 0 or not proc.stdout.strip():
        raise RuntimeError(f"yt-dlp failed ({proc.returncode}): {proc.stderr.strip()[:400]}")
    return json.loads(proc.stdout)


def normalize_tr(text: str) -> str:
    replacements = {
        "İ": "i", "I": "i", "ı": "i",
        "Ş": "s", "ş": "s",
        "Ğ": "g", "ğ": "g",
        "Ü": "u", "ü": "u",
        "Ö": "o", "ö": "o",
        "Ç": "c", "ç": "c",
    }
    out = text
    for k, v in replacements.items():
        out = out.replace(k, v)
    return out.lower()


def score_candidate(entry: dict[str, Any], episode_num: int) -> int:
    title = entry.get("title") or ""
    norm = normalize_tr(title)
    channel = normalize_tr(entry.get("channel") or entry.get("uploader") or "")
    duration = entry.get("duration") or 0

    if "deniz yildizi" not in norm:
        return -1000

    # Must match exact episode number before "bolum"
    ep_pattern = rf"(?<!\d){episode_num}\s*\.?\s*bolum\b"
    if not re.search(ep_pattern, norm):
        return -1000

    # Reject clips, trailers, parts, wrong seasons, compilation/long versions, watermarked re-uploads
    bad_words = [
        "fragman", "ozet", "sahne", "kisim", "part ", "bolum 2",
        "2. sezon", "3. sezon", "4. sezon", "5. sezon", "6. sezon",
        "tek parca degil", "uzun versiyon", "tum bolumler", "en iyi",
    ]
    for bad in bad_words:
        if bad in norm:
            return -500

    # Strongly penalize watermarked foreign/re-upload channels (e.g. Web TV 2.0 has Hebrew logo)
    if "web tv" in channel or "2.0" in channel:
        return -300

    score = 0
    # Full episode duration for Deniz Yildizi is typically 35-55 min (2100-3300s)
    if 1800 <= duration <= 3600:
        score += 100
    elif 1200 <= duration < 1800:
        score += 40
    elif duration > 0 and (duration < 900 or duration > 4500):
        score -= 400

    # Strongly prefer exact official Turkish "Deniz Yıldızı" channel
    if channel.strip() == "deniz yildizi":
        score += 200
    elif "deniz yildizi" in channel:
        score += 60
    elif any(k in channel for k in ["fox", "now", "star tv", "focus", "tv8", "show"]):
        score += 50

    if "1. sezon" in norm or "sezon 1" in norm:
        score += 10

    return score


def extract_max_resolution(info: dict[str, Any]) -> str:
    formats = info.get("formats") or []
    best_h = 0
    best_w = 0
    for f in formats:
        if f.get("vcodec") in (None, "none"):
            continue
        h = f.get("height") or 0
        w = f.get("width") or 0
        if h > best_h:
            best_h = h
            best_w = w
    if best_h > 0:
        return f"{best_h}p ({best_w}x{best_h})"
    return "unknown"


def find_episode(ytdlp: str, episode_num: int) -> dict[str, Any] | None:
    queries = [
        f"ytsearch8:Deniz Yıldızı {episode_num}. Bölüm",
        f"ytsearch6:Deniz Yıldızı {episode_num}. Bölüm full",
    ]
    candidates: dict[str, dict[str, Any]] = {}
    for q in queries:
        try:
            data = run_ytdlp_json(ytdlp, ["--flat-playlist", q])
        except Exception:
            continue
        for entry in data.get("entries") or []:
            vid = entry.get("id")
            if vid and vid not in candidates:
                candidates[vid] = entry

    ranked = sorted(
        candidates.values(),
        key=lambda e: (score_candidate(e, episode_num), e.get("duration") or 0),
        reverse=True,
    )

    best = None
    for cand in ranked:
        if score_candidate(cand, episode_num) < 0:
            continue
        best = cand
        break

    if not best:
        return None

    url = best.get("webpage_url") or best.get("url")
    if url and not url.startswith("http"):
        url = f"https://www.youtube.com/watch?v={best['id']}"

    # Fetch full metadata (formats, exact duration, channel) without downloading
    info = run_ytdlp_json(ytdlp, ["--no-playlist", "--skip-download", url])
    return {
        "episode": episode_num,
        "title": info.get("title") or best.get("title") or f"Deniz Yıldızı {episode_num}. Bölüm",
        "url": info.get("webpage_url") or url,
        "duration": int(info.get("duration") or best.get("duration") or 0),
        "max_resolution": extract_max_resolution(info),
        "channel": info.get("channel") or info.get("uploader") or best.get("channel") or "Unknown",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Find official YouTube URLs for Deniz Yildizi Season 1 episodes.")
    parser.add_argument("--start", type=int, default=1, help="First episode number (default: 1)")
    parser.add_argument("--end", type=int, default=10, help="Last episode number (default: 10)")
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent / "season1_ep1_10.json",
        help="Output JSON path (default: scripts/season1_ep1_10.json)",
    )
    args = parser.parse_args()

    ytdlp = find_ytdlp()
    results: list[dict[str, Any]] = []

    for ep in range(args.start, args.end + 1):
        print(f"[Ep {ep:02d}] Searching YouTube metadata...", flush=True)
        item = find_episode(ytdlp, ep)
        if item:
            mins = item["duration"] // 60
            secs = item["duration"] % 60
            print(
                f"  -> Found: {item['title']} | {mins}m{secs:02d}s | {item['max_resolution']} | {item['channel']}",
                flush=True,
            )
            results.append(item)
        else:
            print(f"  -> NOT FOUND for Episode {ep}", file=sys.stderr, flush=True)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\nSaved {len(results)}/{args.end - args.start + 1} episodes to {args.out}")
    return 0 if len(results) == (args.end - args.start + 1) else 1


if __name__ == "__main__":
    raise SystemExit(main())
