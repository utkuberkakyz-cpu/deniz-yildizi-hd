#!/usr/bin/env python3
"""
Deniz Yildizi HD - RTX 4050 Video Upscaling, HLS Packaging & R2 Upload Pipeline.

Supports:
  - Sample benchmark & visual comparison mode:
      py -3 scripts/process_episode.py --episode 1 --sample-only
  - Full batch episode processing (AI or Fast mode):
      py -3 scripts/process_episode.py --start 1 --end 10 --mode ai
      py -3 scripts/process_episode.py --start 1 --end 10 --mode fast --upload \
          --r2-remote r2:deniz-yildizi-hd --public-base-url https://cdn.example.com
"""

from __future__ import annotations

import argparse
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any


REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_EPISODES_FILE = Path(__file__).resolve().parent / "season1_ep1_10.json"
DEFAULT_MANIFEST_FILE = REPO_ROOT / "public" / "episodes.json"
DEFAULT_WORK_DIR = Path(r"C:\Temp\deniz-yildizi-work")
DEFAULT_REALESRGAN_EXE = Path(r"C:\Tools\realesrgan-ncnn-vulkan\realesrgan-ncnn-vulkan.exe")


def find_tool(name: str, extra_globs: list[str]) -> str:
    found = shutil.which(name)
    if found:
        return found
    for pattern in extra_globs:
        matches = glob.glob(pattern)
        if matches:
            return matches[0]
    raise FileNotFoundError(f"Required tool '{name}' not found. Run scripts/setup_tools.ps1 first.")


def resolve_tools(realesrgan_path: Path) -> dict[str, str]:
    local_app = os.environ.get("LOCALAPPDATA", "")
    app_data = os.environ.get("APPDATA", "")
    ffmpeg = find_tool(
        "ffmpeg",
        [
            os.path.join(local_app, "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg*", "*", "bin", "ffmpeg.exe"),
            os.path.join(local_app, "Microsoft", "WinGet", "Links", "ffmpeg.exe"),
            r"C:\Tools\ffmpeg\bin\ffmpeg.exe",
        ],
    )
    ffprobe = str(Path(ffmpeg).with_name("ffprobe.exe"))
    if not os.path.isfile(ffprobe):
        ffprobe = find_tool("ffprobe", [])
    ytdlp = find_tool(
        "yt-dlp",
        [
            os.path.join(local_app, "Microsoft", "WinGet", "Links", "yt-dlp.exe"),
            os.path.join(local_app, "Microsoft", "WinGet", "Packages", "yt-dlp.yt-dlp*", "yt-dlp.exe"),
            os.path.join(app_data, "Python", "Python*", "Scripts", "yt-dlp.exe"),
            os.path.join(local_app, "Programs", "Python", "Python*", "Scripts", "yt-dlp.exe"),
        ],
    )
    rclone = shutil.which("rclone") or ""
    if not realesrgan_path.is_file():
        raise FileNotFoundError(f"realesrgan-ncnn-vulkan not found at {realesrgan_path}. Run scripts/setup_tools.ps1.")
    return {
        "ffmpeg": ffmpeg,
        "ffprobe": ffprobe,
        "ytdlp": ytdlp,
        "realesrgan": str(realesrgan_path),
        "rclone": rclone,
    }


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
        tail = log_file.read_text(encoding="utf-8", errors="replace")[-1200:]
        raise RuntimeError(f"Command failed (exit {proc.returncode}). Log: {log_file}\n{tail}")


def probe_video(ffprobe: str, path: Path) -> dict[str, Any]:
    proc = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate,field_order",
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
        num, den = fps_str.split("/", 1)
        fps = float(num) / float(den) if float(den) else 25.0
    else:
        fps = float(fps_str)
    if fps <= 1.0 or fps > 120.0:
        fps = 25.0
    return {
        "duration": duration,
        "width": int(vstream.get("width") or 0),
        "height": int(vstream.get("height") or 0),
        "fps": fps,
        "field_order": vstream.get("field_order") or "progressive",
    }


def detect_interlaced(ffmpeg: str, video_path: Path, log_file: Path) -> bool:
    proc = subprocess.run(
        [
            ffmpeg,
            "-hide_banner",
            "-i",
            str(video_path),
            "-filter:v",
            "idet",
            "-frames:v",
            "150",
            "-an",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    with log_file.open("a", encoding="utf-8", errors="replace") as lf:
        lf.write("\n--- idet ---\n" + proc.stderr[-800:] + "\n")
    m = re.search(
        r"Multi frame detection:\s*TFF:\s*(\d+)\s*BFF:\s*(\d+)\s*Progressive:\s*(\d+)",
        proc.stderr,
    )
    if not m:
        return False
    tff, bff, prog = int(m.group(1)), int(m.group(2)), int(m.group(3))
    interlaced = (tff + bff) > prog
    return interlaced


def download_source(
    tools: dict[str, str],
    url: str,
    out_path: Path,
    log_file: Path,
    sample_start: str | None = None,
    sample_end: str | None = None,
) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.is_file() and out_path.stat().st_size > 10_000:
        return out_path

    ffmpeg_dir = str(Path(tools["ffmpeg"]).parent)
    cmd = [
        tools["ytdlp"],
        "--no-playlist",
        "--ffmpeg-location",
        ffmpeg_dir,
        "-f",
        "bv*+ba/b",
        "--merge-output-format",
        "mp4",
        "-o",
        str(out_path),
    ]
    if sample_start and sample_end:
        cmd.extend(["--download-sections", f"*{sample_start}-{sample_end}", "--force-keyframes-at-cuts"])
    cmd.append(url)
    run_logged(cmd, log_file)
    if not out_path.is_file():
        raise FileNotFoundError(f"Expected downloaded video at {out_path}")
    return out_path


def cinema_2026_grade_filter(cas_strength: float = 0.25, include_local_contrast: bool = False) -> str:
    """
    2026 Modern Drama Restoration grade:
    - Removes 2009 TV 'frosted glass' (milky lifted blacks / low micro-contrast) via S-curve
    - Restores crisp natural micro-detail without waxy/plastic skin
    - Adds subtle organic temporal film grain (noise=alls=3:allf=t+u)
    """
    parts = [
        "curves=m='0/0 0.08/0.03 0.25/0.22 0.50/0.51 0.78/0.82 1/1'",
        "eq=contrast=1.06:brightness=-0.015:saturation=1.10:gamma=0.98",
    ]
    if include_local_contrast:
        parts.append("unsharp=5:5:0.45:3:3:0.0")
    parts.append(f"cas={cas_strength:.2f}")
    parts.append("noise=alls=3:allf=t+u")
    return ",".join(parts)


def scale_720p_filter(cas_strength: float = 0.25, include_local_contrast: bool = False) -> str:
    parts = [
        "scale=1280:720:flags=lanczos:force_original_aspect_ratio=decrease",
        "pad=1280:720:(ow-iw)/2:(oh-ih)/2:black",
        cinema_2026_grade_filter(cas_strength=cas_strength, include_local_contrast=include_local_contrast),
    ]
    return ",".join(parts)


def preclean_filter(is_interlaced: bool, include_deblock: bool = True) -> str:
    parts = []
    if is_interlaced:
        parts.append("yadif=0:-1:0")
    if include_deblock:
        parts.append("deblock=filter=weak:block=4")
    parts.append("hqdn3d=1.2:1.2:4:4")
    return ",".join(parts)


def encode_fast_720p(
    tools: dict[str, str],
    src_video: Path,
    out_mp4: Path,
    is_interlaced: bool,
    target_fps: float,
    log_file: Path,
) -> float:
    # Fast 2026 Restoration order for >=720p sources:
    # 1. Deinterlace (only if interlaced) -> 2. Normalize fps (50->25) ->
    # 3. Lanczos to 1280x720 -> 4. Gentle deblock + hqdn3d -> 5. 2026 Dehaze/S-curve/CAS/Grain
    parts: list[str] = []
    if is_interlaced:
        parts.append("yadif=0:-1:0")
    parts.append(f"fps={target_fps:.3f}")
    parts.append("scale=1280:720:flags=lanczos:force_original_aspect_ratio=decrease")
    parts.append("pad=1280:720:(ow-iw)/2:(oh-ih)/2:black")
    parts.append("deblock=filter=weak:block=4")
    parts.append("hqdn3d=1.2:1.2:4:4")
    parts.append(cinema_2026_grade_filter(cas_strength=0.35, include_local_contrast=True))
    vf = ",".join(parts)
    t0 = time.perf_counter()
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-i",
            str(src_video),
            "-vf",
            vf,
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p5",
            "-profile:v",
            "high",
            "-level:v",
            "4.1",
            "-pix_fmt",
            "yuv420p",
            "-g",
            "50",
            "-b:v",
            "1600k",
            "-maxrate",
            "2200k",
            "-bufsize",
            "3200k",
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
    return time.perf_counter() - t0


def encode_ai_720p_chunked(
    tools: dict[str, str],
    src_video: Path,
    out_mp4: Path,
    work_tmp: Path,
    is_interlaced: bool,
    model: str,
    chunk_seconds: int,
    ai_input_max_height: int,
    log_file: Path,
) -> dict[str, float]:
    """
    Chunked AI upscale pipeline so 45-min episodes never exhaust disk space:
      For each chunk:
        1. FFmpeg pre-clean -> extract PNG frames
        2. realesrgan-ncnn-vulkan (GPU) -> 4x PNG frames
        3. FFmpeg Lanczos downscale to 1280x720 + cas=0.2 -> h264_nvenc chunk MP4
        4. Delete chunk frames immediately
      Then concat video chunks + mux EBU R128 loudnorm AAC 128k audio from original source.
    """
    info = probe_video(tools["ffprobe"], src_video)
    duration = info["duration"]
    fps = info["fps"]
    target_fps = 25.0 if fps > 30.0 else fps

    chunks_dir = work_tmp / "chunks"
    if chunks_dir.exists():
        shutil.rmtree(chunks_dir)
    chunks_dir.mkdir(parents=True, exist_ok=True)

    num_chunks = max(1, math.ceil(duration / chunk_seconds))
    chunk_videos: list[Path] = []
    total_frames = 0
    t_start = time.perf_counter()
    t_esr_total = 0.0

    pre_vf = f"{preclean_filter(is_interlaced)},fps={target_fps:.3f}"
    if ai_input_max_height > 0 and info["height"] > ai_input_max_height:
        pre_vf = f"{pre_vf},scale=-2:{ai_input_max_height}:flags=lanczos"
    post_vf = scale_720p_filter(cas_strength=0.25, include_local_contrast=False)

    for idx in range(num_chunks):
        ss = idx * chunk_seconds
        dur = min(chunk_seconds, max(0.0, duration - ss))
        if dur <= 0.05:
            break

        c_in = chunks_dir / f"c{idx:03d}_in"
        c_out = chunks_dir / f"c{idx:03d}_out"
        c_in.mkdir(parents=True, exist_ok=True)
        c_out.mkdir(parents=True, exist_ok=True)

        # 1. Extract pre-cleaned frames
        extract_cmd = [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-ss",
            f"{ss:.3f}",
            "-t",
            f"{dur:.3f}",
            "-i",
            str(src_video),
            "-vf",
            pre_vf,
            "-fps_mode",
            "passthrough",
            str(c_in / "frame_%06d.png"),
        ]
        run_logged(extract_cmd, log_file)
        in_frames = sorted(c_in.glob("frame_*.png"))
        if not in_frames:
            shutil.rmtree(c_in, ignore_errors=True)
            shutil.rmtree(c_out, ignore_errors=True)
            continue
        total_frames += len(in_frames)

        # 2. RTX 4050 AI Upscale (realesr-general-x4v3 compact live-action model)
        t_esr0 = time.perf_counter()
        esr_cmd = [
            tools["realesrgan"],
            "-i",
            str(c_in),
            "-o",
            str(c_out),
            "-n",
            model,
            "-s",
            "4",
            "-g",
            "0",
            "-j",
            "2:4:2",
            "-f",
            "jpg",
        ]
        run_logged(esr_cmd, log_file)
        t_esr_total += time.perf_counter() - t_esr0

        # 3. Downscale 4x AI output -> crisp 1280x720 Lanczos + 2026 grade, encode h264_nvenc
        chunk_mp4 = chunks_dir / f"chunk_{idx:03d}.mp4"
        run_logged(
            [
                tools["ffmpeg"],
                "-y",
                "-hide_banner",
                "-framerate",
                f"{target_fps:.6f}",
                "-i",
                str(c_out / "frame_%06d.jpg"),
                "-vf",
                post_vf,
                "-c:v",
                "h264_nvenc",
                "-preset",
                "p5",
                "-profile:v",
                "high",
                "-level:v",
                "4.1",
                "-pix_fmt",
                "yuv420p",
                "-g",
                "50",
                "-b:v",
                "1600k",
                "-maxrate",
                "2200k",
                "-bufsize",
                "3200k",
                "-an",
                str(chunk_mp4),
            ],
            log_file,
        )
        chunk_videos.append(chunk_mp4)

        # Clean up PNG frames immediately to protect SSD space
        shutil.rmtree(c_in, ignore_errors=True)
        shutil.rmtree(c_out, ignore_errors=True)

    if not chunk_videos:
        raise RuntimeError("No frames were processed during AI upscale.")

    # Concat video chunks and mux loudnorm AAC 128k audio from source
    if len(chunk_videos) == 1:
        video_only = chunk_videos[0]
    else:
        concat_list = chunks_dir / "concat.txt"
        concat_list.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in chunk_videos) + "\n",
            encoding="utf-8",
        )
        video_only = chunks_dir / "video_all.mp4"
        run_logged(
            [
                tools["ffmpeg"],
                "-y",
                "-hide_banner",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-c",
                "copy",
                str(video_only),
            ],
            log_file,
        )

    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-i",
            str(video_only),
            "-i",
            str(src_video),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0?",
            "-c:v",
            "copy",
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
            "-shortest",
            "-movflags",
            "+faststart",
            str(out_mp4),
        ],
        log_file,
    )

    total_elapsed = time.perf_counter() - t_start
    shutil.rmtree(chunks_dir, ignore_errors=True)

    return {
        "frames": float(total_frames),
        "fps_source": fps,
        "fps_target": target_fps,
        "esr_seconds": t_esr_total,
        "total_seconds": total_elapsed,
        "effective_fps": total_frames / total_elapsed if total_elapsed > 0 else 0.0,
        "esr_fps": total_frames / t_esr_total if t_esr_total > 0 else 0.0,
    }


def package_hls_and_assets(
    tools: dict[str, str],
    master_mp4: Path,
    out_dir: Path,
    log_file: Path,
) -> dict[str, Any]:
    out_dir.mkdir(parents=True, exist_ok=True)
    info = probe_video(tools["ffprobe"], master_mp4)
    duration = info["duration"]

    # 1. Package HLS (6s .ts segments + playlist.m3u8)
    playlist_path = out_dir / "playlist.m3u8"
    seg_pattern = out_dir / "seg_%04d.ts"
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-i",
            str(master_mp4),
            "-c",
            "copy",
            "-hls_time",
            "6",
            "-hls_playlist_type",
            "vod",
            "-hls_flags",
            "independent_segments",
            "-hls_segment_filename",
            str(seg_pattern),
            str(playlist_path),
        ],
        log_file,
    )

    # 2. Extract poster.jpg (~15% into video, or 3s for short clips)
    poster_ss = min(max(3.0, duration * 0.15), max(0.0, duration - 1.0))
    poster_path = out_dir / "poster.jpg"
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-ss",
            f"{poster_ss:.2f}",
            "-i",
            str(master_mp4),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(poster_path),
        ],
        log_file,
    )

    # 3. Generate thumbs.jpg sprite + thumbs.vtt (1 frame every 10s, 160x90 tiles)
    interval = 10
    tile_w, tile_h = 160, 90
    cols = 10
    count = max(1, math.ceil(duration / interval))
    rows = max(1, math.ceil(count / cols))

    thumbs_jpg = out_dir / "thumbs.jpg"
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-i",
            str(master_mp4),
            "-vf",
            f"fps=1/{interval},scale={tile_w}:{tile_h}:flags=lanczos,tile={cols}x{rows}",
            "-frames:v",
            "1",
            "-q:v",
            "4",
            str(thumbs_jpg),
        ],
        log_file,
    )

    def fmt_ts(sec: float) -> str:
        ms = int(round((sec - int(sec)) * 1000))
        s = int(sec)
        h, rem = divmod(s, 3600)
        m, s = divmod(rem, 60)
        return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"

    vtt_lines = ["WEBVTT", ""]
    for i in range(count):
        start_s = i * interval
        end_s = min(duration, (i + 1) * interval)
        if end_s <= start_s:
            end_s = start_s + interval
        col = i % cols
        row = i // cols
        x = col * tile_w
        y = row * tile_h
        vtt_lines.append(f"{fmt_ts(start_s)} --> {fmt_ts(end_s)}")
        vtt_lines.append(f"thumbs.jpg#xywh={x},{y},{tile_w},{tile_h}")
        vtt_lines.append("")

    thumbs_vtt = out_dir / "thumbs.vtt"
    thumbs_vtt.write_text("\n".join(vtt_lines), encoding="utf-8")

    return {
        "duration": int(round(duration)),
        "playlist": str(playlist_path),
        "poster": str(poster_path),
        "thumbs_jpg": str(thumbs_jpg),
        "thumbs_vtt": str(thumbs_vtt),
    }


def upload_to_r2(tools: dict[str, str], local_dir: Path, r2_remote: str, rel_prefix: str, log_file: Path) -> None:
    if not tools["rclone"]:
        raise FileNotFoundError("rclone not found on PATH.")
    dest = f"{r2_remote.rstrip('/')}/{rel_prefix.strip('/')}"
    run_logged(
        [
            tools["rclone"],
            "copy",
            str(local_dir),
            dest,
            "--transfers",
            "8",
            "--checkers",
            "8",
            "--s3-no-check-bucket",
        ],
        log_file,
    )


def update_manifest(
    manifest_path: Path,
    episode_num: int,
    title: str,
    duration: int,
    quality: str,
    public_base_url: str,
    rel_prefix: str,
) -> None:
    if not manifest_path.is_file():
        data: list[dict[str, Any]] = []
    else:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))

    base = public_base_url.rstrip("/")
    prefix = rel_prefix.strip("/")
    ep_id = f"s01e{episode_num:02d}"
    entry = {
        "id": ep_id,
        "season": 1,
        "episode": episode_num,
        "title": f"{episode_num}. Bölüm",
        "subtitle": title,
        "duration": duration,
        "quality": quality,
        "streamUrl": f"{base}/{prefix}/playlist.m3u8",
        "posterUrl": f"{base}/{prefix}/poster.jpg",
        "thumbnailsVtt": f"{base}/{prefix}/thumbs.vtt",
    }

    updated = False
    for idx, item in enumerate(data):
        if item.get("id") == ep_id or (item.get("season") == 1 and item.get("episode") == episode_num):
            # Preserve existing id/title if customized, update URLs & metadata
            entry["id"] = item.get("id", ep_id)
            if item.get("title"):
                entry["title"] = item["title"]
            data[idx] = entry
            updated = True
            break
    if not updated:
        data.append(entry)
        data.sort(key=lambda x: (x.get("season", 1), x.get("episode", 0)))

    manifest_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def generate_side_by_side_video(
    tools: dict[str, str],
    orig_mp4: Path,
    restored_mp4: Path,
    out_mp4: Path,
    target_fps: float,
    log_file: Path,
) -> Path:
    """Create a directly playable side-by-side MP4 (left: original, right: 2026 restored)."""
    fc = (
        f"[0:v]fps={target_fps:.3f},scale=960:540:flags=bilinear:force_original_aspect_ratio=decrease,"
        "pad=960:540:(ow-iw)/2:(oh-ih)/2:black,"
        "pad=964:540:0:0:white[left];"
        f"[1:v]fps={target_fps:.3f},scale=960:540:flags=lanczos:force_original_aspect_ratio=decrease,"
        "pad=960:540:(ow-iw)/2:(oh-ih)/2:black[right];"
        "[left][right]hstack=inputs=2[out]"
    )
    run_logged(
        [
            tools["ffmpeg"],
            "-y",
            "-hide_banner",
            "-i",
            str(orig_mp4),
            "-i",
            str(restored_mp4),
            "-filter_complex",
            fc,
            "-map",
            "[out]",
            "-map",
            "1:a:0?",
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p5",
            "-profile:v",
            "high",
            "-level:v",
            "4.1",
            "-pix_fmt",
            "yuv420p",
            "-b:v",
            "3500k",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out_mp4),
        ],
        log_file,
    )
    return out_mp4


def generate_side_by_side(
    tools: dict[str, str],
    orig_mp4: Path,
    ai_mp4: Path,
    out_dir: Path,
    timestamps: list[float],
    log_file: Path,
) -> list[Path]:
    created: list[Path] = []
    for ts in timestamps:
        out_png = out_dir / f"compare_{int(ts):02d}s_before_after.png"
        # Scale original to 1280x720 with bilinear (as a TV/browser would) on the left,
        # AI-upscaled 1280x720 on the right, separated by a 4px white divider.
        fc = (
            "[0:v]scale=1280:720:flags=bilinear:force_original_aspect_ratio=decrease,"
            "pad=1280:720:(ow-iw)/2:(oh-ih)/2:black,"
            "pad=1284:720:0:0:white[left];"
            "[1:v]scale=1280:720:flags=lanczos:force_original_aspect_ratio=decrease,"
            "pad=1280:720:(ow-iw)/2:(oh-ih)/2:black[right];"
            "[left][right]hstack=inputs=2[out]"
        )
        run_logged(
            [
                tools["ffmpeg"],
                "-y",
                "-hide_banner",
                "-ss",
                f"{ts:.2f}",
                "-i",
                str(orig_mp4),
                "-ss",
                f"{ts:.2f}",
                "-i",
                str(ai_mp4),
                "-filter_complex",
                fc,
                "-map",
                "[out]",
                "-frames:v",
                "1",
                str(out_png),
            ],
            log_file,
        )
        created.append(out_png)
    return created


def resolve_effective_mode(requested_mode: str, force_ai: bool, source_height: int) -> str:
    if force_ai or requested_mode == "ai":
        return "ai"
    if requested_mode == "fast":
        return "fast"
    # Auto rule: >= 720p -> Fast HD (FFmpeg deblock + hqdn3d + cas + NVENC); < 720p -> AI Real-ESRGAN
    return "fast" if source_height >= 720 else "ai"


def run_sample_mode(
    tools: dict[str, str],
    ep_info: dict[str, Any],
    work_dir: Path,
    mode: str,
    force_ai: bool,
    model: str,
    ai_input_max_height: int,
    sample_start: str,
    sample_end: str,
) -> int:
    sample_dir = work_dir / "sample"
    log_file = work_dir / "logs" / f"sample_ep{ep_info['episode']:02d}.log"
    sample_dir.mkdir(parents=True, exist_ok=True)
    # Clean any stale temp directory from previous runs
    shutil.rmtree(sample_dir / "_tmp_ai", ignore_errors=True)

    ep_num = ep_info["episode"]
    raw_clip = sample_dir / f"ep{ep_num:02d}_raw_clean_10s.mp4"
    print(f"[Sample] Downloading 10s slice ({sample_start} - {sample_end}) from Ep {ep_num} ({ep_info['channel']})...", flush=True)
    download_source(tools, ep_info["url"], raw_clip, log_file, sample_start, sample_end)

    src_meta = probe_video(tools["ffprobe"], raw_clip)
    interlaced = detect_interlaced(tools["ffmpeg"], raw_clip, log_file)
    effective_mode = resolve_effective_mode(mode, force_ai, src_meta["height"])
    target_fps = 25.0 if src_meta["fps"] > 30.0 else src_meta["fps"]
    frames_count = max(1, int(round(src_meta["duration"] * target_fps)))
    frames_45m = 45 * 60 * target_fps

    print(
        f"[Sample] Source: {src_meta['width']}x{src_meta['height']} @ {src_meta['fps']:.2f} fps "
        f"(target {target_fps:.0f} fps), {src_meta['duration']:.2f}s, interlaced={interlaced}",
        flush=True,
    )

    # 1. Fast 2026 Restoration benchmark (FFmpeg deblock + hqdn3d + S-curve dehaze + CAS + grain + NVENC)
    fast_mp4 = sample_dir / f"ep{ep_num:02d}_sample_fast_720p.mp4"
    print("[Sample] Running Fast 2026 Restoration (dehaze + S-curve + CAS + grain + NVENC)...", flush=True)
    fast_sec = encode_fast_720p(tools, raw_clip, fast_mp4, interlaced, target_fps, log_file)
    fast_fps = frames_count / fast_sec if fast_sec > 0 else 0.0
    fast_eta_min = (frames_45m / fast_fps) / 60.0 if fast_fps > 0 else 0.0
    fast_size_bytes = fast_mp4.stat().st_size
    fast_est_45m_mb = (fast_size_bytes / max(1.0, src_meta["duration"])) * (45 * 60) / (1024 * 1024)

    # 2. RTX 4050 AI 2026 Restoration (realesr-general-x4v3 + S-curve dehaze + CAS + grain + NVENC)
    ai_mp4 = sample_dir / f"ep{ep_num:02d}_2026_restored_10s.mp4"
    ai_bench: dict[str, Any] | None = None
    primary_mp4 = fast_mp4
    run_ai = (effective_mode == "ai") or (mode == "auto")  # In --sample-only, always test compact AI model too
    if run_ai:
        print(f"[Sample] Running RTX 4050 AI 2026 Restoration ({model} -> 720p + dehaze + grain)...", flush=True)
        ai_stats = encode_ai_720p_chunked(
            tools=tools,
            src_video=raw_clip,
            out_mp4=ai_mp4,
            work_tmp=sample_dir / "_tmp_ai",
            is_interlaced=interlaced,
            model=model,
            chunk_seconds=15,
            ai_input_max_height=ai_input_max_height,
            log_file=log_file,
        )
        ai_eta_min = (frames_45m / ai_stats["effective_fps"]) / 60.0 if ai_stats["effective_fps"] > 0 else 0.0
        ai_size_bytes = ai_mp4.stat().st_size
        ai_est_45m_mb = (ai_size_bytes / max(1.0, src_meta["duration"])) * (45 * 60) / (1024 * 1024)
        ai_bench = {
            "model": model,
            "total_seconds": round(ai_stats["total_seconds"], 2),
            "esr_only_seconds": round(ai_stats["esr_seconds"], 2),
            "effective_fps": round(ai_stats["effective_fps"], 2),
            "esr_only_fps": round(ai_stats["esr_fps"], 2),
            "eta_45min_episode_minutes": round(ai_eta_min, 1),
            "sample_size_kb": round(ai_size_bytes / 1024.0, 1),
            "estimated_45min_size_mb": round(ai_est_45m_mb, 1),
            "output_mp4": str(ai_mp4),
        }
        primary_mp4 = ai_mp4
    else:
        shutil.copy2(fast_mp4, ai_mp4)
        primary_mp4 = ai_mp4

    # 3. Playable side-by-side MP4 (Left: Original, Right: 2026 Restored)
    sbs_mp4 = sample_dir / f"ep{ep_num:02d}_2026_side_by_side_10s.mp4"
    print("[Sample] Generating side-by-side comparison MP4 & high-res PNG...", flush=True)
    generate_side_by_side_video(tools, raw_clip, primary_mp4, sbs_mp4, target_fps, log_file)

    # 4. High-res side-by-side PNG frames
    timestamps = [t for t in (2.0, 5.0, 8.0) if t < max(1.0, src_meta["duration"] - 0.5)]
    if not timestamps:
        timestamps = [0.5]
    compare_pngs = generate_side_by_side(tools, raw_clip, primary_mp4, sample_dir, timestamps, log_file)
    main_compare_png = sample_dir / "compare_2026_before_after.png"
    shutil.copy2(compare_pngs[len(compare_pngs) // 2], main_compare_png)

    # 5. Verify iOS-compatible HLS + poster + VTT sprite generation on the 10s sample
    hls_test_dir = sample_dir / "hls_test"
    hls_info = package_hls_and_assets(tools, primary_mp4, hls_test_dir, log_file)

    bench = {
        "episode": ep_num,
        "channel": ep_info["channel"],
        "source_url": ep_info["url"],
        "source_resolution": f"{src_meta['width']}x{src_meta['height']}",
        "source_fps": round(src_meta["fps"], 3),
        "target_fps": target_fps,
        "sample_duration_sec": round(src_meta["duration"], 2),
        "frames_processed": frames_count,
        "interlaced": interlaced,
        "effective_mode": effective_mode,
        "fast_mode": {
            "total_seconds": round(fast_sec, 2),
            "effective_fps": round(fast_fps, 2),
            "eta_45min_episode_minutes": round(fast_eta_min, 2),
            "sample_size_kb": round(fast_size_bytes / 1024.0, 1),
            "estimated_45min_size_mb": round(fast_est_45m_mb, 1),
        },
        "ai_mode": ai_bench,
        "outputs": {
            "raw_clip": str(raw_clip),
            "restored_2026_mp4": str(ai_mp4),
            "side_by_side_2026_mp4": str(sbs_mp4),
            "fast_sample_mp4": str(fast_mp4),
            "compare_2026_png": str(main_compare_png),
            "comparison_frames": [str(p) for p in compare_pngs],
            "hls_test": hls_info,
        },
    }
    bench_path = sample_dir / "benchmark.json"
    bench_path.write_text(json.dumps(bench, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("\n=== 2026 RESTORATION SAMPLE BENCHMARK ===")
    print(
        f"Source         : {bench['source_resolution']} @ {bench['source_fps']} fps ({ep_info['channel']}) -> "
        f"1280x720 @ {target_fps:.0f} fps ({frames_count} frames)"
    )
    print(
        f"Fast 2026 Mode : {bench['fast_mode']['effective_fps']} fps ({bench['fast_mode']['total_seconds']}s for 10s) "
        f"-> ~{bench['fast_mode']['eta_45min_episode_minutes']} min / 45m ep | "
        f"~{bench['fast_mode']['estimated_45min_size_mb']} MB / 45m ep"
    )
    if ai_bench:
        print(
            f"AI 2026 Mode   : {ai_bench['effective_fps']} fps (ESRGAN {ai_bench['esr_only_fps']} fps, {ai_bench['total_seconds']}s for 10s) "
            f"-> ~{ai_bench['eta_45min_episode_minutes']} min / 45m ep | "
            f"~{ai_bench['estimated_45min_size_mb']} MB / 45m ep"
        )
    print(f"Restored MP4   : {ai_mp4}")
    print(f"Side-by-Side   : {sbs_mp4}")
    print(f"Compare PNG    : {main_compare_png}")
    print(f"Benchmark JSON : {bench_path}")
    return 0


def process_full_episode(
    tools: dict[str, str],
    ep_info: dict[str, Any],
    work_dir: Path,
    mode: str,
    force_ai: bool,
    model: str,
    chunk_seconds: int,
    ai_input_max_height: int,
    upload: bool,
    r2_remote: str,
    public_base_url: str,
    manifest_path: Path,
) -> None:
    ep_num = ep_info["episode"]
    log_file = work_dir / "logs" / f"ep{ep_num:02d}.log"
    raw_path = work_dir / "raw" / f"s01_ep{ep_num:02d}.mp4"
    hls_dir = work_dir / "hls" / "s01" / f"ep{ep_num:02d}"

    print(f"\n[Ep {ep_num:02d}] Step 1/5: Downloading source...", flush=True)
    download_source(tools, ep_info["url"], raw_path, log_file)
    meta = probe_video(tools["ffprobe"], raw_path)
    interlaced = detect_interlaced(tools["ffmpeg"], raw_path, log_file)
    effective_mode = resolve_effective_mode(mode, force_ai, meta["height"])
    enc_path = work_dir / "encoded" / f"s01_ep{ep_num:02d}_{effective_mode}_720p.mp4"
    enc_path.parent.mkdir(parents=True, exist_ok=True)
    print(
        f"[Ep {ep_num:02d}] Source: {meta['width']}x{meta['height']} @ {meta['fps']:.2f} fps, "
        f"{meta['duration']/60:.1f} min, interlaced={interlaced} -> mode={effective_mode.upper()}",
        flush=True,
    )

    print(f"[Ep {ep_num:02d}] Step 2/5: Processing & encoding ({effective_mode} -> 720p h264_nvenc)...", flush=True)
    if effective_mode == "ai":
        stats = encode_ai_720p_chunked(
            tools=tools,
            src_video=raw_path,
            out_mp4=enc_path,
            work_tmp=work_dir / f"_tmp_ep{ep_num:02d}",
            is_interlaced=interlaced,
            model=model,
            chunk_seconds=chunk_seconds,
            ai_input_max_height=ai_input_max_height,
            log_file=log_file,
        )
        print(
            f"[Ep {ep_num:02d}] AI upscale finished in {stats['total_seconds']/60:.1f} min "
            f"({stats['effective_fps']:.2f} fps).",
            flush=True,
        )
        quality_label = "720p AI HD"
    else:
        target_fps = 25.0 if meta["fps"] > 30.0 else meta["fps"]
        elapsed = encode_fast_720p(tools, raw_path, enc_path, interlaced, target_fps, log_file)
        print(f"[Ep {ep_num:02d}] Fast HD encode finished in {elapsed/60:.2f} min.", flush=True)
        quality_label = "720p HD"

    print(f"[Ep {ep_num:02d}] Step 3/5: Packaging HLS + poster + VTT sprite...", flush=True)
    hls_info = package_hls_and_assets(tools, enc_path, hls_dir, log_file)

    rel_prefix = f"s01/ep{ep_num:02d}"
    if upload:
        print(f"[Ep {ep_num:02d}] Step 4/5: Uploading to {r2_remote}/{rel_prefix}...", flush=True)
        upload_to_r2(tools, hls_dir, r2_remote, rel_prefix, log_file)
        if public_base_url:
            print(f"[Ep {ep_num:02d}] Step 5/5: Updating {manifest_path}...", flush=True)
            update_manifest(
                manifest_path=manifest_path,
                episode_num=ep_num,
                title=ep_info["title"],
                duration=hls_info["duration"],
                quality=quality_label,
                public_base_url=public_base_url,
                rel_prefix=rel_prefix,
            )
    else:
        print(f"[Ep {ep_num:02d}] Done locally: {hls_dir} (pass --upload to push to R2)", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Deniz Yildizi HD RTX 4050 Video Pipeline")
    parser.add_argument("--episode", type=int, help="Process a single episode number")
    parser.add_argument("--start", type=int, default=1, help="Batch start episode (default: 1)")
    parser.add_argument("--end", type=int, default=10, help="Batch end episode (default: 10)")
    parser.add_argument("--sample-only", action="store_true", help="Run 10s sample + before/after PNGs + benchmark")
    parser.add_argument("--sample-start", default="05:00", help="Sample slice start (default: 05:00)")
    parser.add_argument("--sample-end", default="05:10", help="Sample slice end (default: 05:10)")
    parser.add_argument(
        "--mode",
        choices=["auto", "fast", "ai"],
        default="auto",
        help="auto: >=720p uses fast HD, <720p uses AI Real-ESRGAN (default: auto)",
    )
    parser.add_argument("--force-ai", action="store_true", help="Force Real-ESRGAN AI upscale even for >=720p sources")
    parser.add_argument("--model", default="realesr-general-x4v3", help="Real-ESRGAN model name (default: realesr-general-x4v3)")
    parser.add_argument("--chunk-seconds", type=int, default=60, help="AI chunk duration in seconds (default: 60)")
    parser.add_argument(
        "--ai-input-max-height",
        type=int,
        default=480,
        help="Cap pre-clean input height before 4x Real-ESRGAN to avoid 8K overhead (default: 480, 0=native)",
    )
    parser.add_argument("--upload", action="store_true", help="Upload HLS output to Cloudflare R2 via rclone")
    parser.add_argument("--r2-remote", default="r2:deniz-yildizi-hd", help="rclone R2 remote path")
    parser.add_argument("--public-base-url", default="", help="Public R2 base URL for episodes.json")
    parser.add_argument("--episodes-file", type=Path, default=DEFAULT_EPISODES_FILE, help="Episode URLs JSON")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_FILE, help="Frontend public/episodes.json")
    parser.add_argument("--work-dir", type=Path, default=DEFAULT_WORK_DIR, help="Working directory outside repo")
    parser.add_argument("--realesrgan", type=Path, default=DEFAULT_REALESRGAN_EXE, help="Path to realesrgan-ncnn-vulkan.exe")
    args = parser.parse_args()

    if not args.episodes_file.is_file():
        print(f"Episodes file not found: {args.episodes_file}. Run scripts/find_episodes.py first.", file=sys.stderr)
        return 1

    episodes_data = json.loads(args.episodes_file.read_text(encoding="utf-8"))
    by_num = {int(item["episode"]): item for item in episodes_data}
    tools = resolve_tools(args.realesrgan)

    if args.sample_only:
        ep_num = args.episode or args.start
        if ep_num not in by_num:
            print(f"Episode {ep_num} not found in {args.episodes_file}", file=sys.stderr)
            return 1
        return run_sample_mode(
            tools,
            by_num[ep_num],
            args.work_dir,
            args.mode,
            args.force_ai,
            args.model,
            args.ai_input_max_height,
            args.sample_start,
            args.sample_end,
        )

    start_ep = args.episode if args.episode is not None else args.start
    end_ep = args.episode if args.episode is not None else args.end

    for ep_num in range(start_ep, end_ep + 1):
        if ep_num not in by_num:
            print(f"[Ep {ep_num:02d}] Skipped: not in {args.episodes_file}", file=sys.stderr)
            continue
        process_full_episode(
            tools=tools,
            ep_info=by_num[ep_num],
            work_dir=args.work_dir,
            mode=args.mode,
            force_ai=args.force_ai,
            model=args.model,
            chunk_seconds=args.chunk_seconds,
            ai_input_max_height=args.ai_input_max_height,
            upload=args.upload,
            r2_remote=args.r2_remote,
            public_base_url=args.public_base_url,
            manifest_path=args.manifest,
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
