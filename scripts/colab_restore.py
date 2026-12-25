#!/usr/bin/env python3
"""
Deniz Yildizi HD - Google Colab GPU Video Restoration & Hugging Face Dataset Upload Pipeline.

Design principles (faithful broadcast restoration):
  - NO frosted-glass haze ("buzlu cam efekti olmasin")
  - PRESERVE original broadcast colors, brightness, and natural skin tones
    (no dark/orange cinematic color grading, no aggressive S-curve, no saturation boost)
  - Pure PyTorch FP16 `SRVGGNetCompact` (`realesr-general-x4v3` + `realesr-general-wdn-x4v3`)
    with gentle `denoise_strength=0.35`, cuDNN benchmark + channels_last, and direct FFmpeg pipes
  - iOS Safari + Desktop native `-movflags +faststart` H.264 High L4.1 `yuv420p` MP4 (~550-650 MB/ep),
    AAC 128k 48kHz stereo `loudnorm`, `poster.jpg`, and 10s WebVTT scrub sprite (`thumbs.jpg` + `thumbs.vtt`)
  - Direct upload from Colab to Hugging Face Dataset (`utkubberkksds/dy-hd-stream`) via `HF_TOKEN` env var.

Usage on Google Colab:
  # 10-second sample benchmark + comparison outputs:
  python colab_restore.py --sample-only --episodes-file /content/season1_ep1_10.json

  # Full Episode 1 restore + direct HF Dataset upload:
  HF_TOKEN=... python colab_restore.py --episode 1 --episodes-file /content/season1_ep1_10.json \
      --upload --hf-repo utkubberkksds/dy-hd-stream
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from typing import Any

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F


WEIGHT_URLS = {
    "orig": "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth",
    "wdn": "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-wdn-x4v3.pth",
}

DEFAULT_EP1_URL = "https://www.youtube.com/watch?v=zqxaYqfj8aQ"
DEFAULT_HF_REPO = "utkubberkksds/dy-hd-stream"


class SRVGGNetCompact(nn.Module):
    """Compact VGG-style super-resolution network matching realesr-general-x4v3 weights."""

    def __init__(
        self,
        num_in_ch: int = 3,
        num_out_ch: int = 3,
        num_feat: int = 64,
        num_conv: int = 32,
        upscale: int = 4,
    ) -> None:
        super().__init__()
        self.upscale = upscale
        self.body = nn.ModuleList()
        self.body.append(nn.Conv2d(num_in_ch, num_feat, 3, 1, 1))
        self.body.append(nn.PReLU(num_parameters=num_feat))
        for _ in range(num_conv):
            self.body.append(nn.Conv2d(num_feat, num_feat, 3, 1, 1))
            self.body.append(nn.PReLU(num_parameters=num_feat))
        self.body.append(nn.Conv2d(num_feat, num_out_ch * upscale * upscale, 3, 1, 1))
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        out = x
        for layer in self.body:
            out = layer(out)
        out = self.upsampler(out)
        base = F.interpolate(x, scale_factor=self.upscale, mode="nearest")
        return out + base


def download_file(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.is_file() and dest.stat().st_size > 100_000:
        return dest
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"[Weights] Downloading {dest.name}...", flush=True)
    urllib.request.urlretrieve(url, str(tmp))
    tmp.replace(dest)
    return dest


def load_realesr_general_x4v3(
    weights_dir: Path,
    denoise_strength: float = 0.35,
    device: str = "cuda",
    use_fp16: bool = True,
) -> nn.Module:
    """Load realesr-general-x4v3 with gentle DNI blending against wdn (weak-denoise) weights."""
    orig_path = download_file(WEIGHT_URLS["orig"], weights_dir / "realesr-general-x4v3.pth")
    wdn_path = download_file(WEIGHT_URLS["wdn"], weights_dir / "realesr-general-wdn-x4v3.pth")

    def _extract_state(path: Path) -> dict[str, torch.Tensor]:
        ckpt = torch.load(str(path), map_location="cpu", weights_only=True)
        if isinstance(ckpt, dict):
            if "params_ema" in ckpt:
                return ckpt["params_ema"]
            if "params" in ckpt:
                return ckpt["params"]
        return ckpt

    state_orig = _extract_state(orig_path)
    state_wdn = _extract_state(wdn_path)

    dn = max(0.0, min(1.0, float(denoise_strength)))
    blended = {k: dn * state_orig[k] + (1.0 - dn) * state_wdn[k] for k in state_orig}

    model = SRVGGNetCompact(num_in_ch=3, num_out_ch=3, num_feat=64, num_conv=32, upscale=4)
    model.load_state_dict(blended, strict=True)
    model.eval()
    model = model.to(device)
    if device.startswith("cuda"):
        torch.backends.cudnn.benchmark = True
        model = model.to(memory_format=torch.channels_last)
        if use_fp16:
            model = model.half()
    return model


def run_cmd(cmd: list[str], check: bool = True, capture: bool = False) -> subprocess.CompletedProcess[str]:
    if capture:
        return subprocess.run(cmd, capture_output=True, text=True, check=check)
    return subprocess.run(cmd, check=check)


def has_nvenc() -> bool:
    """Check whether ffmpeg on this VM has working h264_nvenc."""
    try:
        res = subprocess.run(
            [
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "color=c=black:s=256x256:d=0.2",
                "-c:v",
                "h264_nvenc",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        return res.returncode == 0
    except Exception:
        return False


def video_encoder_args(use_nvenc: bool, bitrate_k: int = 1650) -> list[str]:
    maxrate_k = int(bitrate_k * 1.45)
    bufsize_k = bitrate_k * 2
    if use_nvenc:
        return [
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p5",
            "-rc",
            "vbr",
            "-cq",
            "22",
            "-b:v",
            f"{bitrate_k}k",
            "-maxrate",
            f"{maxrate_k}k",
            "-bufsize",
            f"{bufsize_k}k",
            "-profile:v",
            "high",
            "-level:v",
            "4.1",
            "-pix_fmt",
            "yuv420p",
            "-g",
            "50",
        ]
    return [
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "21",
        "-maxrate",
        f"{maxrate_k}k",
        "-bufsize",
        f"{bufsize_k}k",
        "-profile:v",
        "high",
        "-level:v",
        "4.1",
        "-pix_fmt",
        "yuv420p",
        "-g",
        "50",
    ]


def probe_video(path: Path) -> dict[str, Any]:
    proc = run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate,field_order",
            "-of",
            "json",
            str(path),
        ],
        capture=True,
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


def detect_interlaced(video_path: Path) -> bool:
    proc = subprocess.run(
        [
            "ffmpeg",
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
        check=False,
    )
    m = re.search(
        r"Multi frame detection:\s*TFF:\s*(\d+)\s*BFF:\s*(\d+)\s*Progressive:\s*(\d+)",
        proc.stderr,
    )
    if not m:
        return False
    tff, bff, prog = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return (tff + bff) > prog


def download_source(
    url: str,
    out_path: Path,
    sample_start: str | None = None,
    sample_end: str | None = None,
) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.is_file() and out_path.stat().st_size > 10_000:
        meta = probe_video(out_path)
        if meta["width"] > 0 and meta["height"] > 0:
            return out_path

    js_args: list[str] = []
    if shutil.which("deno"):
        js_args = ["--js-runtimes", "deno", "--remote-components", "ejs:github"]
    elif shutil.which("node"):
        js_args = ["--js-runtimes", "node", "--remote-components", "ejs:github"]

    attempts = [
        [
            "yt-dlp",
            "--no-playlist",
            *js_args,
            "-f",
            "bv*[height<=1080][protocol!=m3u8_native][ext=mp4]+ba[protocol!=m3u8_native][ext=m4a]/bv*[height<=1080][protocol!=m3u8_native]+ba[protocol!=m3u8_native]/bv*[height<=1080]+ba/b",
            "--merge-output-format",
            "mp4",
            "-o",
            str(out_path),
        ],
        [
            "yt-dlp",
            "--no-playlist",
            *js_args,
            "--extractor-args",
            "youtube:player_client=tv,web",
            "-f",
            "bv*[height<=1080][protocol!=m3u8_native]+ba[protocol!=m3u8_native]/bv*[height<=1080]+ba/b",
            "--merge-output-format",
            "mp4",
            "-o",
            str(out_path),
        ],
    ]

    last_err: Exception | None = None
    for base_cmd in attempts:
        cmd = list(base_cmd)
        if sample_start and sample_end:
            cmd.extend(["--download-sections", f"*{sample_start}-{sample_end}", "--force-keyframes-at-cuts"])
        cmd.append(url)
        try:
            for stale in (out_path.with_suffix(out_path.suffix + ".part"), out_path):
                if stale.exists():
                    stale.unlink()
            run_cmd(cmd)
            if out_path.is_file() and out_path.stat().st_size > 10_000:
                meta = probe_video(out_path)
                if meta["width"] > 0 and meta["height"] > 0:
                    return out_path
                raise RuntimeError("Downloaded file has no video stream")
        except Exception as exc:
            last_err = exc
            print(f"[Download] Attempt failed ({exc}), trying fallback...", flush=True)

    raise FileNotFoundError(f"Download failed for {url}: {last_err}")


def compute_even_dims(src_w: int, src_h: int, target_h: int) -> tuple[int, int]:
    aspect = src_w / max(1, src_h)
    w = int(round(target_h * aspect))
    w = max(2, w - (w % 2))
    h = max(2, target_h - (target_h % 2))
    return w, h


def restore_video_gpu(
    src_video: Path,
    out_mp4: Path,
    model: nn.Module,
    use_nvenc: bool,
    ai_input_height: int = 360,
    out_height: int = 720,
    bitrate_k: int = 1650,
    batch_size: int = 12,
    device: str = "cuda",
    use_fp16: bool = True,
) -> dict[str, Any]:
    """
    Stream-restore video on Colab GPU with zero intermediate frame files:
      FFmpeg (deinterlace? + fps=25 + weak deblock + scale to ai_input_height)
        -> PyTorch FP16 realesr-general-x4v3 (batched, channels_last)
        -> GPU antialiased bicubic downscale to out_w x out_h
        -> FFmpeg (faithful haze-clear eq=contrast=1.04:gamma=0.98,cas=0.15 + NVENC H.264 High L4.1 + AAC loudnorm + faststart)
    """
    meta = probe_video(src_video)
    interlaced = detect_interlaced(src_video)
    target_fps = 25.0 if meta["fps"] > 30.0 else meta["fps"]
    est_total_frames = max(1, int(round(meta["duration"] * target_fps)))

    in_w, in_h = compute_even_dims(meta["width"], meta["height"], ai_input_height)
    out_w, out_h = (1280, 720) if out_height == 720 else compute_even_dims(meta["width"], meta["height"], out_height)

    pre_filters: list[str] = []
    if interlaced:
        pre_filters.append("yadif=0:-1:0")
    pre_filters.append(f"fps={target_fps:.3f}")
    pre_filters.append("deblock=filter=weak:block=4")
    pre_filters.append(f"scale={in_w}:{in_h}:flags=lanczos")
    pre_vf = ",".join(pre_filters)

    # Faithful post-polish: gently clears milky haze while preserving original colors & skin tones
    post_vf = "eq=contrast=1.04:gamma=0.98,cas=0.15"

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    frame_bytes_in = in_w * in_h * 3

    dec_cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(src_video),
        "-vf",
        pre_vf,
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "pipe:1",
    ]

    enc_cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{out_w}x{out_h}",
        "-r",
        f"{target_fps:.6f}",
        "-i",
        "pipe:0",
        "-i",
        str(src_video),
        "-map",
        "0:v:0",
        "-map",
        "1:a:0?",
        "-vf",
        post_vf,
        *video_encoder_args(use_nvenc, bitrate_k=bitrate_k),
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
    ]

    dec_proc = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
    enc_proc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)

    total_frames = 0
    t0 = time.perf_counter()
    t_gpu_total = 0.0
    last_log_t = t0
    batch_buf: list[np.ndarray] = []

    def _flush_batch(frames_list: list[np.ndarray]) -> None:
        nonlocal t_gpu_total
        tg0 = time.perf_counter()
        arr = np.stack(frames_list, axis=0)
        tensor = torch.from_numpy(arr).to(device=device, non_blocking=True)
        tensor = tensor.permute(0, 3, 1, 2)
        if device.startswith("cuda"):
            tensor = tensor.to(memory_format=torch.channels_last)
        tensor = tensor.half().div_(255.0) if (use_fp16 and device.startswith("cuda")) else tensor.float().div_(255.0)

        with torch.inference_mode():
            sr = model(tensor)
            sr = F.interpolate(sr.float(), size=(out_h, out_w), mode="bicubic", align_corners=False, antialias=True)
            sr = sr.clamp_(0.0, 1.0).mul_(255.0).round_().to(torch.uint8)
            out_np = sr.permute(0, 2, 3, 1).contiguous().cpu().numpy()

        if device.startswith("cuda"):
            torch.cuda.synchronize()
        t_gpu_total += time.perf_counter() - tg0
        assert enc_proc.stdin is not None
        enc_proc.stdin.write(out_np.tobytes())

    try:
        assert dec_proc.stdout is not None
        while True:
            raw = dec_proc.stdout.read(frame_bytes_in)
            if not raw or len(raw) < frame_bytes_in:
                break
            frame = np.frombuffer(raw, dtype=np.uint8).reshape((in_h, in_w, 3)).copy()
            batch_buf.append(frame)
            total_frames += 1
            if len(batch_buf) >= batch_size:
                _flush_batch(batch_buf)
                batch_buf.clear()
                now = time.perf_counter()
                if now - last_log_t >= 30.0:
                    el = now - t0
                    fps_now = total_frames / max(el, 1e-6)
                    pct = min(100.0, 100.0 * total_frames / est_total_frames)
                    eta_min = max(0.0, (est_total_frames - total_frames) / max(fps_now, 1e-6) / 60.0)
                    print(
                        f"  [Progress] {total_frames}/{est_total_frames} ({pct:.1f}%) | "
                        f"{fps_now:.2f} fps | ETA {eta_min:.1f} min",
                        flush=True,
                    )
                    last_log_t = now
        if batch_buf:
            _flush_batch(batch_buf)
            batch_buf.clear()
    finally:
        if dec_proc.stdout:
            dec_proc.stdout.close()
        if enc_proc.stdin:
            enc_proc.stdin.close()
        dec_rc = dec_proc.wait()
        enc_rc = enc_proc.wait()

    if dec_rc != 0:
        raise RuntimeError(f"FFmpeg decode pipe failed with exit code {dec_rc}")
    if enc_rc != 0:
        raise RuntimeError(f"FFmpeg encode pipe failed with exit code {enc_rc}")

    elapsed = time.perf_counter() - t0
    eff_fps = total_frames / elapsed if elapsed > 0 else 0.0
    gpu_fps = total_frames / t_gpu_total if t_gpu_total > 0 else 0.0
    frames_45m = 45 * 60 * target_fps
    eta_45m_min = (frames_45m / eff_fps) / 60.0 if eff_fps > 0 else 0.0

    return {
        "source_resolution": f"{meta['width']}x{meta['height']}",
        "ai_input_resolution": f"{in_w}x{in_h}",
        "output_resolution": f"{out_w}x{out_h}",
        "source_fps": round(meta["fps"], 3),
        "target_fps": target_fps,
        "interlaced": interlaced,
        "duration_sec": round(meta["duration"], 2),
        "frames_processed": total_frames,
        "total_seconds": round(elapsed, 2),
        "gpu_only_seconds": round(t_gpu_total, 2),
        "effective_fps": round(eff_fps, 2),
        "gpu_only_fps": round(gpu_fps, 2),
        "eta_45min_episode_minutes": round(eta_45m_min, 2),
        "encoder": "h264_nvenc" if use_nvenc else "libx264",
    }


def generate_side_by_side_outputs(
    orig_mp4: Path,
    restored_mp4: Path,
    sbs_mp4: Path,
    compare_png: Path,
    target_fps: float,
    use_nvenc: bool,
) -> None:
    fc_video = (
        f"[0:v]fps={target_fps:.3f},scale=960:540:flags=bilinear:force_original_aspect_ratio=decrease,"
        "pad=960:540:(ow-iw)/2:(oh-ih)/2:black,"
        "pad=964:540:0:0:white[left];"
        f"[1:v]fps={target_fps:.3f},scale=960:540:flags=lanczos:force_original_aspect_ratio=decrease,"
        "pad=960:540:(ow-iw)/2:(oh-ih)/2:black[right];"
        "[left][right]hstack=inputs=2[out]"
    )
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(orig_mp4),
            "-i",
            str(restored_mp4),
            "-filter_complex",
            fc_video,
            "-map",
            "[out]",
            "-map",
            "1:a:0?",
            *video_encoder_args(use_nvenc, bitrate_k=3600),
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
            str(sbs_mp4),
        ]
    )

    meta = probe_video(restored_mp4)
    ts = min(5.0, max(0.5, meta["duration"] * 0.5))
    fc_png = (
        "[0:v]scale=1280:720:flags=bilinear:force_original_aspect_ratio=decrease,"
        "pad=1280:720:(ow-iw)/2:(oh-ih)/2:black,"
        "pad=1284:720:0:0:white[left];"
        "[1:v]scale=1280:720:flags=lanczos:force_original_aspect_ratio=decrease,"
        "pad=1280:720:(ow-iw)/2:(oh-ih)/2:black[right];"
        "[left][right]hstack=inputs=2[out]"
    )
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{ts:.2f}",
            "-i",
            str(orig_mp4),
            "-ss",
            f"{ts:.2f}",
            "-i",
            str(restored_mp4),
            "-filter_complex",
            fc_png,
            "-map",
            "[out]",
            "-frames:v",
            "1",
            str(compare_png),
        ]
    )


def package_episode_assets(
    master_mp4: Path,
    out_dir: Path,
    delivery_format: str = "mp4",
) -> dict[str, Any]:
    """Package episode directory: video.mp4 (faststart) or HLS + poster.jpg + 10s VTT sprite."""
    out_dir.mkdir(parents=True, exist_ok=True)
    meta = probe_video(master_mp4)
    duration = meta["duration"]

    result: dict[str, Any] = {"duration": int(round(duration)), "format": delivery_format}

    if delivery_format == "hls":
        playlist_path = out_dir / "playlist.m3u8"
        seg_pattern = out_dir / "seg_%04d.ts"
        run_cmd(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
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
            ]
        )
        result["stream_file"] = "playlist.m3u8"
    else:
        video_dst = out_dir / "video.mp4"
        if master_mp4.resolve() != video_dst.resolve():
            shutil.copy2(master_mp4, video_dst)
        result["stream_file"] = "video.mp4"
        result["size_mb"] = round(video_dst.stat().st_size / (1024 * 1024), 2)

    # Poster (~15% into episode)
    poster_ss = min(max(3.0, duration * 0.15), max(0.0, duration - 1.0))
    poster_path = out_dir / "poster.jpg"
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{poster_ss:.2f}",
            "-i",
            str(master_mp4),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(poster_path),
        ]
    )

    # WebVTT scrub sprite (1 frame every 10s, 160x90 tiles, 10 cols)
    interval = 10
    tile_w, tile_h = 160, 90
    cols = 10
    count = max(1, math.ceil(duration / interval))
    rows = max(1, math.ceil(count / cols))

    thumbs_jpg = out_dir / "thumbs.jpg"
    run_cmd(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(master_mp4),
            "-vf",
            f"fps=1/{interval},scale={tile_w}:{tile_h}:flags=lanczos,tile={cols}x{rows}",
            "-frames:v",
            "1",
            "-q:v",
            "4",
            str(thumbs_jpg),
        ]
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
        vtt_lines.append(f"{fmt_ts(start_s)} --> {fmt_ts(end_s)}")
        vtt_lines.append(f"thumbs.jpg#xywh={col * tile_w},{row * tile_h},{tile_w},{tile_h}")
        vtt_lines.append("")

    thumbs_vtt = out_dir / "thumbs.vtt"
    thumbs_vtt.write_text("\n".join(vtt_lines), encoding="utf-8")

    result["poster"] = str(poster_path)
    result["thumbs_jpg"] = str(thumbs_jpg)
    result["thumbs_vtt"] = str(thumbs_vtt)
    return result


def upload_dir_to_hf(
    local_dir: Path,
    path_in_repo: str,
    hf_repo: str,
    commit_message: str,
) -> str:
    """Upload packaged episode folder directly from Colab to Hugging Face Dataset."""
    token = os.environ.get("HF_TOKEN", "").strip()
    if not token:
        raise RuntimeError("HF_TOKEN environment variable is required for --upload.")

    from huggingface_hub import HfApi

    api = HfApi(token=token)
    prefix = path_in_repo.strip("/")
    api.upload_folder(
        folder_path=str(local_dir),
        path_in_repo=prefix,
        repo_id=hf_repo,
        repo_type="dataset",
        commit_message=commit_message,
    )
    public_base = f"https://huggingface.co/datasets/{hf_repo}/resolve/main"
    print(f"[HF] Uploaded {local_dir} -> {public_base}/{prefix}/", flush=True)
    return public_base


def build_episode_manifest_entry(
    ep_info: dict[str, Any],
    duration: int,
    quality: str,
    public_base_url: str,
    path_in_repo: str,
    stream_file: str = "video.mp4",
) -> dict[str, Any]:
    ep_num = int(ep_info["episode"])
    base = public_base_url.rstrip("/")
    prefix = path_in_repo.strip("/")
    return {
        "id": f"s01e{ep_num:02d}",
        "season": 1,
        "episode": ep_num,
        "title": f"{ep_num}. Bölüm",
        "subtitle": ep_info.get("title", f"Deniz Yıldızı {ep_num}. Bölüm"),
        "duration": duration,
        "quality": quality,
        "streamUrl": f"{base}/{prefix}/{stream_file}" if base else "",
        "posterUrl": f"{base}/{prefix}/poster.jpg" if base else "",
        "thumbnailsVtt": f"{base}/{prefix}/thumbs.vtt" if base else "",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Deniz Yildizi HD - Google Colab GPU Restoration & HF Upload")
    parser.add_argument("--sample-only", action="store_true", help="Run 10s sample restoration + comparison + benchmark")
    parser.add_argument("--episode", type=int, help="Single episode number")
    parser.add_argument("--start", type=int, default=1, help="Batch start episode (default: 1)")
    parser.add_argument("--end", type=int, default=10, help="Batch end episode (default: 10)")
    parser.add_argument("--sample-start", default="05:00", help="Sample start timestamp (default: 05:00)")
    parser.add_argument("--sample-end", default="05:10", help="Sample end timestamp (default: 05:10)")
    parser.add_argument("--episodes-file", type=Path, default=Path("/content/season1_ep1_10.json"))
    parser.add_argument("--work-dir", type=Path, default=Path("/content/dy_work"))
    parser.add_argument("--weights-dir", type=Path, default=Path("/content/weights"))
    parser.add_argument("--denoise-strength", type=float, default=0.35, help="Gentle DNI denoise strength (default: 0.35)")
    parser.add_argument("--ai-input-height", type=int, default=360, help="Pre-AI height before 4x upscale (default: 360)")
    parser.add_argument("--out-height", type=int, default=720, choices=[720, 1080], help="Output height (default: 720)")
    parser.add_argument("--bitrate-k", type=int, default=1650, help="Target video bitrate kbps (default: 1650)")
    parser.add_argument("--batch-size", type=int, default=12, help="GPU batch size (default: 12)")
    parser.add_argument("--format", choices=["mp4", "hls"], default="mp4", help="Delivery format (default: mp4)")
    parser.add_argument("--upload", action="store_true", help="Upload packaged episode directly to Hugging Face Dataset")
    parser.add_argument("--hf-repo", default=DEFAULT_HF_REPO, help=f"HF Dataset repo (default: {DEFAULT_HF_REPO})")
    args = parser.parse_args()

    device = "cuda" if torch.cuda.is_available() else "cpu"
    gpu_name = torch.cuda.get_device_name(0) if device == "cuda" else "CPU"
    use_fp16 = device == "cuda"
    use_nvenc = has_nvenc()
    print(f"[Env] Device={gpu_name} | FP16={use_fp16} | NVENC={use_nvenc}", flush=True)

    if args.episodes_file.is_file():
        episodes_data = json.loads(args.episodes_file.read_text(encoding="utf-8"))
        by_num = {int(item["episode"]): item for item in episodes_data}
    else:
        by_num = {
            1: {
                "episode": 1,
                "title": "Deniz Yıldızı 1. Bölüm",
                "url": DEFAULT_EP1_URL,
                "channel": "Deniz Yıldızı",
            }
        }

    model = load_realesr_general_x4v3(
        weights_dir=args.weights_dir,
        denoise_strength=args.denoise_strength,
        device=device,
        use_fp16=use_fp16,
    )

    if args.sample_only:
        ep_num = args.episode or args.start
        ep_info = by_num[ep_num]
        sample_dir = args.work_dir / "sample"
        sample_dir.mkdir(parents=True, exist_ok=True)

        raw_clip = sample_dir / f"ep{ep_num:02d}_raw_10s.mp4"
        restored_mp4 = sample_dir / f"ep{ep_num:02d}_colab_faithful_10s.mp4"
        sbs_mp4 = sample_dir / f"ep{ep_num:02d}_colab_side_by_side_10s.mp4"
        compare_png = sample_dir / "compare_colab_faithful.png"

        print(f"[Sample] Downloading Ep {ep_num} slice {args.sample_start}-{args.sample_end}...", flush=True)
        download_source(ep_info["url"], raw_clip, args.sample_start, args.sample_end)

        print(
            f"[Sample] Restoring on {gpu_name} (realesr-general-x4v3, denoise={args.denoise_strength}, "
            f"in_h={args.ai_input_height} -> out_h={args.out_height}, batch={args.batch_size})...",
            flush=True,
        )
        stats = restore_video_gpu(
            src_video=raw_clip,
            out_mp4=restored_mp4,
            model=model,
            use_nvenc=use_nvenc,
            ai_input_height=args.ai_input_height,
            out_height=args.out_height,
            bitrate_k=args.bitrate_k,
            batch_size=args.batch_size,
            device=device,
            use_fp16=use_fp16,
        )

        generate_side_by_side_outputs(
            orig_mp4=raw_clip,
            restored_mp4=restored_mp4,
            sbs_mp4=sbs_mp4,
            compare_png=compare_png,
            target_fps=stats["target_fps"],
            use_nvenc=use_nvenc,
        )

        pkg_test = package_episode_assets(restored_mp4, sample_dir / "pkg_test", delivery_format=args.format)
        size_bytes = restored_mp4.stat().st_size
        est_45m_mb = (size_bytes / max(1.0, stats["duration_sec"])) * (45 * 60) / (1024 * 1024)
        bench = {
            "gpu": gpu_name,
            "denoise_strength": args.denoise_strength,
            "batch_size": args.batch_size,
            **stats,
            "sample_size_kb": round(size_bytes / 1024.0, 1),
            "estimated_45min_size_mb": round(est_45m_mb, 1),
            "outputs": {
                "restored_mp4": str(restored_mp4),
                "side_by_side_mp4": str(sbs_mp4),
                "compare_png": str(compare_png),
                "pkg_test": pkg_test,
            },
        }
        bench_path = sample_dir / "benchmark_colab.json"
        bench_path.write_text(json.dumps(bench, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        print("\n=== COLAB GPU FAITHFUL RESTORATION BENCHMARK ===", flush=True)
        print(json.dumps(bench, ensure_ascii=False, indent=2), flush=True)
        return 0

    start_ep = args.episode if args.episode is not None else args.start
    end_ep = args.episode if args.episode is not None else args.end
    manifest_entries: list[dict[str, Any]] = []
    quality_label = f"{args.out_height}p AI HD"
    public_base = f"https://huggingface.co/datasets/{args.hf_repo}/resolve/main"

    for ep_num in range(start_ep, end_ep + 1):
        if ep_num not in by_num:
            print(f"[Ep {ep_num:02d}] Skipped (not in episodes file)", flush=True)
            continue
        ep_info = by_num[ep_num]
        ep_slug = f"s01e{ep_num:02d}"
        raw_path = args.work_dir / "raw" / f"{ep_slug}.mp4"
        pkg_dir = args.work_dir / "pkg" / ep_slug
        enc_path = pkg_dir / "video.mp4" if args.format == "mp4" else (args.work_dir / "encoded" / f"{ep_slug}.mp4")

        print(f"\n[Ep {ep_num:02d}] Downloading {ep_info['url']}...", flush=True)
        download_source(ep_info["url"], raw_path)

        print(
            f"[Ep {ep_num:02d}] Restoring on {gpu_name} "
            f"(in_h={args.ai_input_height} -> out_h={args.out_height}, bitrate={args.bitrate_k}k, batch={args.batch_size})...",
            flush=True,
        )
        stats = restore_video_gpu(
            src_video=raw_path,
            out_mp4=enc_path,
            model=model,
            use_nvenc=use_nvenc,
            ai_input_height=args.ai_input_height,
            out_height=args.out_height,
            bitrate_k=args.bitrate_k,
            batch_size=args.batch_size,
            device=device,
            use_fp16=use_fp16,
        )
        print(
            f"[Ep {ep_num:02d}] Restored in {stats['total_seconds'] / 60:.1f} min "
            f"({stats['effective_fps']} fps, GPU {stats['gpu_only_fps']} fps)",
            flush=True,
        )

        print(f"[Ep {ep_num:02d}] Packaging {args.format.upper()} + poster.jpg + VTT sprite...", flush=True)
        pkg_info = package_episode_assets(enc_path, pkg_dir, delivery_format=args.format)
        print(f"[Ep {ep_num:02d}] Package info: {json.dumps(pkg_info)}", flush=True)

        if args.upload:
            print(f"[Ep {ep_num:02d}] Uploading {pkg_dir} -> HF Dataset {args.hf_repo}/{ep_slug}...", flush=True)
            public_base = upload_dir_to_hf(
                local_dir=pkg_dir,
                path_in_repo=ep_slug,
                hf_repo=args.hf_repo,
                commit_message=f"feat: add {ep_slug} restored {args.out_height}p AI HD",
            )

        entry = build_episode_manifest_entry(
            ep_info=ep_info,
            duration=pkg_info["duration"],
            quality=quality_label,
            public_base_url=public_base if args.upload else "",
            path_in_repo=ep_slug,
            stream_file=pkg_info["stream_file"],
        )
        entry["stats"] = {
            "restore_minutes": round(stats["total_seconds"] / 60.0, 2),
            "effective_fps": stats["effective_fps"],
            "size_mb": pkg_info.get("size_mb", 0),
        }
        manifest_entries.append(entry)

        # Clean temporary files to keep Colab disk free
        raw_path.unlink(missing_ok=True)
        if args.format == "hls":
            enc_path.unlink(missing_ok=True)
        if args.upload:
            shutil.rmtree(pkg_dir, ignore_errors=True)

    manifest_out = args.work_dir / "episodes_updated.json"
    manifest_out.parent.mkdir(parents=True, exist_ok=True)
    manifest_out.write_text(json.dumps(manifest_entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("\n=== UPDATED EPISODES.JSON ENTRIES ===", flush=True)
    print(json.dumps(manifest_entries, ensure_ascii=False, indent=2), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
