#!/usr/bin/env python3
"""
Deniz Yildizi HD - Local RTX 4050 NVIDIA RTX VSR Ultra (1080p Full HD) Batch Pipeline.

Per-episode flow (1 -> 10 sequentially):
  1. Download clean native source from YouTube (scripts/season1_ep1_10.json)
  2. NVIDIA RTX VSR Ultra 2x supersample (1080p->4K, 720p->1440p) via fast-rtxvsr
  3. FFmpeg Lanczos 1920x1080 + cas=0.18 + h264_nvenc p7 CQ20 3.2M (High L4.1, BT.709, loudnorm AAC 128k, +faststart)
  4. Generate poster.jpg (~15% mark) + thumbs.jpg & thumbs.vtt (10s interval, 160x90)
  5. Upload s01eXX/ folder to Hugging Face dataset repo (HfApi.upload_folder)
  6. Update public/episodes.json -> npm.cmd run build -> commit/push main + deploy dist/ to gh-pages
  7. Verify live HF video URL (HTTP 200/302 HEAD) & clean up all temporary media files immediately.
"""

from __future__ import annotations

import argparse
import glob
import json
import math
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parent.parent
EPISODES_SOURCE = Path(__file__).resolve().parent / "season1_ep1_10.json"
MANIFEST_PATH = REPO_ROOT / "public" / "episodes.json"
WORK_ROOT = Path(r"C:\Temp\deniz-yildizi-work")
BATCH_DIR = WORK_ROOT / "batch"
LOG_DIR = WORK_ROOT / "logs"
HF_ENV_PATH = WORK_ROOT / ".hf.env"
VSR_VENV = Path(r"C:\Tools\rtxvsr-venv")
VSR_EXE = VSR_VENV / "Scripts" / "fast-rtxvsr.exe"
VSR_PY = VSR_VENV / "Scripts" / "python.exe"


def find_tool(name: str, extra_globs: list[str]) -> str:
    found = shutil.which(name)
    if found:
        return found
    for pattern in extra_globs:
        matches = glob.glob(pattern)
        if matches:
            return matches[0]
    raise FileNotFoundError(f"Required tool '{name}' not found.")


def resolve_tools() -> dict[str, str]:
    local_app = os.environ.get("LOCALAPPDATA", "")
    ffmpeg = find_tool(
        "ffmpeg",
        [
            os.path.join(local_app, "Microsoft", "WinGet", "Links", "ffmpeg.exe"),
            os.path.join(local_app, "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg*", "*", "bin", "ffmpeg.exe"),
        ],
    )
    ffprobe = str(Path(ffmpeg).with_name("ffprobe.exe"))
    ytdlp = find_tool(
        "yt-dlp",
        [
            os.path.join(local_app, "Microsoft", "WinGet", "Links", "yt-dlp.exe"),
            os.path.join(local_app, "Microsoft", "WinGet", "Packages", "yt-dlp.yt-dlp*", "yt-dlp.exe"),
        ],
    )
    if not VSR_EXE.is_file() or not VSR_PY.is_file():
        raise FileNotFoundError(f"RTX VSR venv missing at {VSR_VENV}")
    return {
        "ffmpeg": ffmpeg,
        "ffprobe": ffprobe,
        "ytdlp": ytdlp,
        "vsr_exe": str(VSR_EXE),
        "vsr_py": str(VSR_PY),
    }


def load_hf_env(path: Path) -> dict[str, str]:
    if not path.is_file():
        raise FileNotFoundError(f"HF env file missing: {path}")
    cfg: dict[str, str] = {}
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        cfg[k.strip()] = v.strip().strip('"').strip("'")
    if not cfg.get("HF_TOKEN") or not cfg.get("HF_REPO_ID"):
        raise ValueError("HF_TOKEN or HF_REPO_ID missing in .hf.env")
    return cfg


def run_logged(cmd: list[str], log_file: Path, cwd: Path | None = None) -> None:
    log_file.parent.mkdir(parents=True, exist_ok=True)
    with log_file.open("a", encoding="utf-8", errors="replace") as lf:
        lf.write(f"\n>>> CMD: {' '.join(cmd)}\n")
        lf.flush()
        proc = subprocess.run(
            cmd,
            stdout=lf,
            stderr=lf,
            cwd=str(cwd) if cwd else None,
            check=False,
        )
    if proc.returncode != 0:
        tail = log_file.read_text(encoding="utf-8", errors="replace")[-1500:]
        raise RuntimeError(f"Command failed (exit {proc.returncode}). Log: {log_file}\n{tail}")


def probe_video(ffprobe: str, path: Path) -> dict[str, Any]:
    proc = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    data = json.loads(proc.stdout)
    duration = float(data.get("format", {}).get("duration") or 0.0)
    vstream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    fps_str = vstream.get("avg_frame_rate") or vstream.get("r_frame_rate") or "25/1"
    if "/" in fps_str:
        n, d = fps_str.split("/", 1)
        fps = float(n) / float(d) if float(d) else 25.0
    else:
        fps = float(fps_str)
    if fps <= 1.0 or fps > 120.0:
        fps = 25.0
    return {
        "duration": duration,
        "width": int(vstream.get("width") or 1920),
        "height": int(vstream.get("height") or 1080),
        "fps": fps,
    }


def download_episode(tools: dict[str, str], url: str, out_path: Path, log_file: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.is_file() and out_path.stat().st_size > 50_000_000:
        return
    ffmpeg_dir = str(Path(tools["ffmpeg"]).parent)
    run_logged(
        [
            tools["ytdlp"],
            "--no-warnings",
            "--no-playlist",
            "--ffmpeg-location",
            ffmpeg_dir,
            "-f",
            "bv*[height<=1080]+ba/bv*+ba/b",
            "--merge-output-format",
            "mp4",
            "-o",
            str(out_path),
            url,
        ],
        log_file,
    )
    if not out_path.is_file():
        raise FileNotFoundError(f"Download missing: {out_path}")


def run_rtx_vsr(tools: dict[str, str], raw_mp4: Path, vsr_dir: Path, target_w: int, target_h: int, log_file: Path) -> Path:
    if vsr_dir.exists():
        shutil.rmtree(vsr_dir)
    vsr_dir.mkdir(parents=True, exist_ok=True)
    bitrate = "40000000" if target_h >= 2160 else "25000000"
    run_logged(
        [
            tools["vsr_exe"],
            "run",
            "--python",
            tools["vsr_py"],
            "--width",
            str(target_w),
            "--height",
            str(target_h),
            "--quality",
            "ULTRA",
            "--codec",
            "h264",
            "--preset",
            "P7",
            "--bitrate",
            bitrate,
            "--out-dir",
            str(vsr_dir),
            str(raw_mp4),
        ],
        log_file,
    )
    mp4s = sorted(vsr_dir.glob("*.mp4"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not mp4s:
        raise FileNotFoundError(f"RTX VSR produced no MP4 in {vsr_dir}")
    return mp4s[0]


def encode_final_1080p(tools: dict[str, str], vsr_mp4: Path, out_mp4: Path, log_file: Path) -> None:
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(vsr_mp4),
            "-vf",
            "scale=1920:1080:flags=lanczos,cas=0.18",
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p7",
            "-rc",
            "vbr",
            "-cq",
            "20",
            "-b:v",
            "3.2M",
            "-maxrate",
            "4.5M",
            "-bufsize",
            "9M",
            "-spatial-aq",
            "1",
            "-temporal-aq",
            "1",
            "-rc-lookahead",
            "20",
            "-profile:v",
            "high",
            "-level:v",
            "4.1",
            "-pix_fmt",
            "yuv420p",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-movflags",
            "+faststart",
            str(out_mp4),
        ],
        log_file,
    )


def generate_poster_and_vtt(tools: dict[str, str], video_mp4: Path, out_dir: Path, duration: float, log_file: Path) -> None:
    # 1. poster.jpg at ~15%
    poster_ss = min(max(30.0, duration * 0.15), max(1.0, duration - 5.0))
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{poster_ss:.2f}",
            "-i",
            str(video_mp4),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(out_dir / "poster.jpg"),
        ],
        log_file,
    )

    # 2. thumbs.jpg + thumbs.vtt (10s interval, 160x90 tiles, 10 columns)
    interval = 10
    tile_w, tile_h = 160, 90
    cols = 10
    count = max(1, math.ceil(duration / interval))
    rows = max(1, math.ceil(count / cols))

    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(video_mp4),
            "-vf",
            f"fps=1/{interval},scale={tile_w}:{tile_h}:flags=lanczos,tile={cols}x{rows}",
            "-frames:v",
            "1",
            "-q:v",
            "4",
            str(out_dir / "thumbs.jpg"),
        ],
        log_file,
    )

    def fmt_ts(sec: float) -> str:
        ms = int(round((sec - int(sec)) * 1000))
        s = int(sec)
        h, rem = divmod(s, 3600)
        m, s = divmod(rem, 60)
        return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"

    lines = ["WEBVTT", ""]
    for i in range(count):
        s0 = i * interval
        s1 = min(duration, (i + 1) * interval)
        if s1 <= s0:
            s1 = s0 + interval
        x = (i % cols) * tile_w
        y = (i // cols) * tile_h
        lines.append(f"{fmt_ts(s0)} --> {fmt_ts(s1)}")
        lines.append(f"thumbs.jpg#xywh={x},{y},{tile_w},{tile_h}")
        lines.append("")
    (out_dir / "thumbs.vtt").write_text("\n".join(lines), encoding="utf-8")


def upload_to_hf(hf_cfg: dict[str, str], out_dir: Path, ep_id: str) -> str:
    from huggingface_hub import HfApi

    api = HfApi(token=hf_cfg["HF_TOKEN"])
    repo_id = hf_cfg["HF_REPO_ID"]
    api.upload_folder(
        folder_path=str(out_dir),
        path_in_repo=ep_id,
        repo_id=repo_id,
        repo_type="dataset",
        commit_message=f"Upload {ep_id} (1080p Full HD RTX VSR Ultra)",
    )
    base = hf_cfg.get("HF_PUBLIC_URL") or f"https://huggingface.co/datasets/{repo_id}/resolve/main"
    return base.rstrip("/")


def verify_live_url(url: str) -> int:
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "deniz-yildizi-hd-verifier"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return int(resp.status)


def update_manifest_and_deploy(
    ep_num: int,
    ep_id: str,
    source_title: str,
    duration_sec: int,
    hf_base_url: str,
    log_file: Path,
) -> None:
    data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    stream_url = f"{hf_base_url}/{ep_id}/video.mp4"
    poster_url = f"{hf_base_url}/{ep_id}/poster.jpg"
    vtt_url = f"{hf_base_url}/{ep_id}/thumbs.vtt"

    updated = False
    for item in data:
        if item.get("id") == ep_id or (item.get("season") == 1 and item.get("episode") == ep_num):
            item["id"] = ep_id
            item["season"] = 1
            item["episode"] = ep_num
            item["duration"] = duration_sec
            item["quality"] = "1080p Full HD"
            item["streamUrl"] = stream_url
            item["posterUrl"] = poster_url
            item["thumbnailsVtt"] = vtt_url
            sub = item.get("subtitle") or ""
            if "hazırlanıyor" in sub.lower() or "demo" in sub.lower() or not sub.strip():
                item["subtitle"] = source_title
            updated = True
            break
    if not updated:
        data.append(
            {
                "id": ep_id,
                "season": 1,
                "episode": ep_num,
                "title": f"{ep_num}. Bölüm",
                "subtitle": source_title,
                "duration": duration_sec,
                "quality": "1080p Full HD",
                "streamUrl": stream_url,
                "posterUrl": poster_url,
                "thumbnailsVtt": vtt_url,
            }
        )
        data.sort(key=lambda x: (x.get("season", 1), x.get("episode", 0)))

    MANIFEST_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 1. Build frontend
    run_logged(["npm.cmd", "run", "build"], log_file, cwd=REPO_ROOT)

    # 2. Commit & push ONLY public/episodes.json (+ scripts/rtxvsr_batch.py if untracked/modified) on main
    run_logged(["git", "add", "public/episodes.json"], log_file, cwd=REPO_ROOT)
    batch_script_rel = "scripts/rtxvsr_batch.py"
    if (REPO_ROOT / batch_script_rel).is_file():
        run_logged(["git", "add", batch_script_rel], log_file, cwd=REPO_ROOT)

    diff_check = subprocess.run(
        ["git", "diff", "--cached", "--quiet"],
        cwd=str(REPO_ROOT),
        check=False,
    )
    if diff_check.returncode != 0:
        run_logged(
            ["git", "commit", "-m", f"feat(media): publish {ep_id} 1080p Full HD (RTX VSR Ultra)"],
            log_file,
            cwd=REPO_ROOT,
        )
        run_logged(["git", "push", "origin", "main"], log_file, cwd=REPO_ROOT)

    # 3. Deploy dist/ + .nojekyll to origin/gh-pages via isolated temp repo (never touches main worktree)
    remote_url = subprocess.run(
        ["git", "remote", "get-url", "origin"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()

    gh_tmp = WORK_ROOT / "gh_pages_deploy"
    if gh_tmp.exists():
        shutil.rmtree(gh_tmp)
    shutil.copytree(REPO_ROOT / "dist", gh_tmp)
    (gh_tmp / ".nojekyll").write_text("", encoding="utf-8")

    run_logged(["git", "init", "-b", "gh-pages"], log_file, cwd=gh_tmp)
    run_logged(["git", "add", "-A"], log_file, cwd=gh_tmp)
    run_logged(
        ["git", "commit", "-m", f"deploy: {ep_id} 1080p Full HD"],
        log_file,
        cwd=gh_tmp,
    )
    run_logged(["git", "push", "--force", remote_url, "HEAD:gh-pages"], log_file, cwd=gh_tmp)
    shutil.rmtree(gh_tmp, ignore_errors=True)


def process_episode(ep_num: int, ep_info: dict[str, Any], tools: dict[str, str], hf_cfg: dict[str, str]) -> dict[str, Any]:
    ep_id = f"s01e{ep_num:02d}"
    log_file = LOG_DIR / f"rtxvsr_batch_{ep_id}.log"
    if log_file.exists():
        log_file.unlink()
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    BATCH_DIR.mkdir(parents=True, exist_ok=True)

    raw_mp4 = BATCH_DIR / f"ep{ep_num:02d}_raw.mp4"
    vsr_dir = BATCH_DIR / f"ep{ep_num:02d}_vsr_tmp"
    out_dir = BATCH_DIR / f"ep{ep_num:02d}_out"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    t_all = time.perf_counter()
    print(f"[{ep_id}] 1/6 Downloading source: {ep_info['url']}", flush=True)
    download_episode(tools, ep_info["url"], raw_mp4, log_file)
    meta = probe_video(tools["ffprobe"], raw_mp4)
    vsr_w, vsr_h = meta["width"] * 2, meta["height"] * 2
    print(
        f"[{ep_id}] Source: {meta['width']}x{meta['height']} @ {meta['fps']:.2f}fps ({meta['duration']/60:.1f}m) -> RTX VSR Ultra {vsr_w}x{vsr_h}",
        flush=True,
    )

    t_vsr = time.perf_counter()
    print(f"[{ep_id}] 2/6 Running NVIDIA RTX VSR Ultra ({vsr_w}x{vsr_h})...", flush=True)
    vsr_mp4 = run_rtx_vsr(tools, raw_mp4, vsr_dir, vsr_w, vsr_h, log_file)
    vsr_sec = time.perf_counter() - t_vsr
    est_frames = meta["duration"] * meta["fps"]
    vsr_fps = est_frames / vsr_sec if vsr_sec > 0 else 0.0
    print(f"[{ep_id}] RTX VSR done in {vsr_sec/60:.1f}m ({vsr_fps:.2f} fps).", flush=True)

    # Free raw download early to minimize peak SSD usage
    raw_mp4.unlink(missing_ok=True)

    t_enc = time.perf_counter()
    final_mp4 = out_dir / "video.mp4"
    print(f"[{ep_id}] 3/6 Encoding final 1080p Full HD (cas=0.18, NVENC p7 CQ20 3.2M, loudnorm)...", flush=True)
    encode_final_1080p(tools, vsr_mp4, final_mp4, log_file)
    enc_sec = time.perf_counter() - t_enc
    size_mb = final_mp4.stat().st_size / (1024 * 1024)
    print(f"[{ep_id}] Final encode done in {enc_sec/60:.1f}m ({size_mb:.1f} MB).", flush=True)

    # Free large 4K intermediate immediately
    shutil.rmtree(vsr_dir, ignore_errors=True)

    print(f"[{ep_id}] 4/6 Generating poster.jpg + thumbs.jpg + thumbs.vtt...", flush=True)
    final_meta = probe_video(tools["ffprobe"], final_mp4)
    duration_int = int(round(final_meta["duration"]))
    generate_poster_and_vtt(tools, final_mp4, out_dir, final_meta["duration"], log_file)

    print(f"[{ep_id}] 5/6 Uploading {ep_id}/ to Hugging Face ({hf_cfg['HF_REPO_ID']})...", flush=True)
    hf_base = upload_to_hf(hf_cfg, out_dir, ep_id)
    live_video_url = f"{hf_base}/{ep_id}/video.mp4"
    http_status = verify_live_url(live_video_url)
    print(f"[{ep_id}] HF upload verified (HTTP {http_status}): {live_video_url}", flush=True)

    print(f"[{ep_id}] 6/6 Updating episodes.json, building, pushing main + gh-pages...", flush=True)
    update_manifest_and_deploy(ep_num, ep_id, ep_info["title"], duration_int, hf_base, log_file)

    # Final SSD cleanup
    shutil.rmtree(out_dir, ignore_errors=True)
    total_min = (time.perf_counter() - t_all) / 60.0

    summary = {
        "id": ep_id,
        "episode": ep_num,
        "duration_sec": duration_int,
        "size_mb": round(size_mb, 1),
        "vsr_fps": round(vsr_fps, 2),
        "vsr_min": round(vsr_sec / 60.0, 1),
        "encode_min": round(enc_sec / 60.0, 1),
        "total_min": round(total_min, 1),
        "http_status": http_status,
        "stream_url": live_video_url,
    }
    print(f"[{ep_id}] COMPLETE: {json.dumps(summary)}", flush=True)
    return summary


def main() -> int:
    parser = argparse.ArgumentParser(description="RTX VSR Ultra 1080p Full HD batch pipeline")
    parser.add_argument("--episode", type=int, help="Process a single episode (1-10)")
    parser.add_argument("--start", type=int, default=1, help="Start episode (default: 1)")
    parser.add_argument("--end", type=int, default=10, help="End episode (default: 10)")
    args = parser.parse_args()

    episodes_list = json.loads(EPISODES_SOURCE.read_text(encoding="utf-8"))
    by_num = {int(e["episode"]): e for e in episodes_list}
    tools = resolve_tools()
    hf_cfg = load_hf_env(HF_ENV_PATH)

    start_ep = args.episode if args.episode is not None else args.start
    end_ep = args.episode if args.episode is not None else args.end

    for ep_num in range(start_ep, end_ep + 1):
        if ep_num not in by_num:
            print(f"[Ep {ep_num:02d}] Not found in {EPISODES_SOURCE}", file=sys.stderr)
            return 1
        process_episode(ep_num, by_num[ep_num], tools, hf_cfg)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
