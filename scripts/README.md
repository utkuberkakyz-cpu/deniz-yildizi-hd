# Deniz Yıldızı HD — Video Pipeline (`scripts/`)

RTX 4050 Laptop GPU (6 GB VRAM) + Windows PowerShell 5.1 için uçtan uca indirme, AI/hızlı HD iyileştirme, iPhone/iOS Safari %100 uyumlu HLS paketleme ve Cloudflare R2 yükleme araçları.

> **Önemli:** Tüm geçici/ham medya dosyaları `C:\Temp\deniz-yildizi-work` klasöründe tutulur; asla proje deposu (`C:\projects\Ayça dizi`) içine yazılmaz.

## Dosyalar

- `scripts/setup_tools.ps1`: FFmpeg (`h264_nvenc` doğrulamalı), `yt-dlp` ve `realesrgan-ncnn-vulkan` (`C:\Tools\realesrgan-ncnn-vulkan`) kurulum ve GPU doğrulaması.
- `scripts/find_episodes.py`: YouTube üzerinden resmi *Deniz Yıldızı* 1. Sezon 1–10. bölüm kaynaklarını bulur ve `scripts/season1_ep1_10.json` dosyasını oluşturur.
- `scripts/process_episode.py`: 10 saniyelik kalite/FPS testi (`--sample-only`) ve tam bölüm işleme (`--start 1 --end 10`, `--mode ai` veya `--mode fast`), HLS + poster + VTT sprite üretimi, `rclone` ile Cloudflare R2 yükleme ve `public/episodes.json` güncellemesi.

## 1. Kurulum ve GPU Doğrulama

```powershell
powershell -ExecutionPolicy Bypass -File "C:\projects\Ayça dizi\scripts\setup_tools.ps1"
```

## 2. Bölüm Kaynaklarını Bulma (1–10. Bölümler — Temiz Resmi Türkçe Kanal)

```powershell
py -3 "C:\projects\Ayça dizi\scripts\find_episodes.py"
```

Çıktı: `scripts/season1_ep1_10.json` (10/10 bölüm temiz resmi Türkçe **`Deniz Yıldızı`** kanalından — 9 bölüm **1080p 1920x1080**, 9. bölüm **720p 1280x720**, yabancı kanal logosu yok).

## 3. 10 Saniyelik 2026 Restorasyon Kalite & FPS Testi

1. Bölümün `05:00–05:10` aralığını indirir, hem **Fast 2026 Restorasyon** hem **RTX 4050 AI 2026 Restorasyon** (`realesr-general-x4v3`) çalıştırır, doğrudan izlenebilir MP4'ler, yan yana önce/sonra MP4 & PNG ve `benchmark.json` üretir:

```powershell
py -3 "C:\projects\Ayça dizi\scripts\process_episode.py" --episode 1 --sample-only
```

Çıktılar: `C:\Temp\deniz-yildizi-work\sample\`
- `ep01_2026_restored_10s.mp4` (2026 AI Restorasyon — doğrudan izlenebilir)
- `ep01_2026_side_by_side_10s.mp4` (sol: orijinal, sağ: 2026 restorasyon — doğrudan izlenebilir)
- `compare_2026_before_after.png` (yüksek çözünürlüklü yan yana PNG kare)
- `ep01_sample_fast_720p.mp4` ve `benchmark.json`

## 4. Tam Bölüm İşleme (2026 Restorasyon Hattı)

2009 TV master'ındaki "buzlu cam" (lifted blacks / sisli görüntü) sorununu çözen S-eğrisi siyah seviyesi (`curves`), doğal kontrast/renk (`eq`), mikro-keskinlik (`cas`) ve plastikliği önleyen ince film greni (`noise=alls=3:allf=t+u`) her iki modda da uygulanır.

`process_episode.py` varsayılan olarak **`--mode auto`** ile çalışır:
- **`--mode fast` (otomatik `>= 720p`):** FFmpeg `deblock` + `hqdn3d` + Lanczos 720p + 2026 S-eğrisi/CAS/film greni + `loudnorm` + `h264_nvenc` High L4.1.
  - **RTX 4050 Ölçülen Hız (10s):** **112.16 fps** (`2.23 sn`) → 45 dk bölüm başına **~10.0 dk** ve **~561 MB** (10 bölüm ≈ **5.6 GB**, R2 10 GB ücretsiz kotasına rahatça sığar).
- **`--mode ai` / `--force-ai` (otomatik `< 720p`):** **`realesr-general-x4v3`** (kompakt canlı çekim AI modeli, 60 sn parçalı) + 2026 S-eğrisi/CAS/film greni + `h264_nvenc` High L4.1.
  - **RTX 4050 Ölçülen Hız (10s):** **6.65 fps** (ESRGAN GPU **8.82 fps**, `37.6 sn`) → 45 dk bölüm başına **~169 dk (~2.8 saat)** ve **~554 MB** (`realesrgan-x4plus`'tan ~17.5× daha hızlı).

```powershell
# 1–10. bölümleri yerel HLS olarak üret (Fast 2026 Restorasyon, ~10 dk/bölüm)
py -3 "C:\projects\Ayça dizi\scripts\process_episode.py" --start 1 --end 10

# Maksimum AI doku restorasyonu (realesr-general-x4v3) ile işlemek için:
py -3 "C:\projects\Ayça dizi\scripts\process_episode.py" --episode 1 --force-ai
```

## 5. Cloudflare R2'ye Yükleme ve `public/episodes.json` Güncelleme

Önce `rclone config` ile `r2` remote'u tanımlı olmalıdır. Ardından `--upload` ve `--public-base-url` ile tüm 1–10. bölümleri işleyip R2'ye yükleyebilir ve web portalının `public/episodes.json` dosyasını otomatik güncelleyebilirsiniz:

```powershell
py -3 "C:\projects\Ayça dizi\scripts\process_episode.py" `
  --start 1 --end 10 `
  --upload `
  --r2-remote "r2:deniz-yildizi-hd" `
  --public-base-url "https://pub-XXXXXXXX.r2.dev"
```

## Teknik Kodlama Profili (iPhone / iOS Safari %100 Uyumlu)

- **Video:** `h264_nvenc`, High Profile (`-profile:v high -level:v 4.1`), `yuv420p`, `1280x720`, 25 fps, GOP `-g 50`, `-b:v 1600k -maxrate 2200k -bufsize 3200k`
- **Ses:** `aac` 128 kbps, 48 kHz, stereo (`-ac 2`), EBU R128 `loudnorm=I=-16:TP=-1.5:LRA=11`
- **HLS:** 6 saniyelik `.ts` segmentler (`seg_%04d.ts`), `-hls_playlist_type vod`, `-hls_flags independent_segments`
- **Ek Varlıklar:** `poster.jpg` + `thumbs.jpg` (160x90 tile sprite, her 10 sn 1 kare) + `thumbs.vtt`
