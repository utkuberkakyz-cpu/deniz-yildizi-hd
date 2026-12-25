# Backlog Log — Ayça Dizi

Tamamlanan işlerin kronolojik kaydı, doğrulama sonuçları ve ajan notları.

## 2026-12-25 13:02
- **İş:** Proje başlangıç altyapısı kuruldu (`/proje-baslangic`).
- **Değişiklikler:** `antigravity.md`, `agent.md` (NTFS Hard Link → `antigravity.md`), `backlog.md`, `backlog-log.md` oluşturuldu; Sıfır Seviye Protokol Seti, Netleştirme & Sorgulama Protokolü (`/grill-me`) ve Backlog/Log protokolü işlendi.
- **Doğrulama:** `fsutil hardlink list` ile `antigravity.md` ↔ `agent.md` aynı MFT kaydında doğrulandı; 4 dosya proje kökünde mevcut.

## 2026-12-25 13:21
- **İş:** Faz 1 — Web Portalı, iPhone/iOS Safari Uyumlu `CinemaPlayer`, Canlı Doğrulama ve RTX 4050 Video Pipeline (`/swarm` Gemini Neon Medium).
- **Değişiklikler:**
  - Web Portalı (`webapp-builder`): `package.json`, `vite.config.ts`, `index.html` (iOS PWA + `noindex`), `public/manifest.webmanifest`, `public/apple-touch-icon.png`, `public/episodes.json`, `src/types.ts`, `src/state/watchProgress.ts`, `src/main.ts`, `src/styles/theme.css`, `.github/workflows/deploy.yml`.
  - Oynatıcı (`player-builder`): `src/player/CinemaPlayer.ts`, `src/player/vttThumbnails.ts`, `src/styles/player.css` (iOS native HLS, `playsinline`, immersive fullscreen, PiP, Göz Koruma filtresi, Ekran Kilidi, çift dokunuş ±10sn, VTT önizleme, Bölüm Çekmecesi, 5sn otomatik geçiş, klavye kısayolları).
  - Video Pipeline (`pipeline-engineer`): `scripts/setup_tools.ps1` (FFmpeg 9.1 NVENC, yt-dlp, realesrgan-ncnn-vulkan RTX 4050), `scripts/find_episodes.py` (`season1_ep1_10.json`), `scripts/process_episode.py` (akıllı `auto` mod + iOS HLS L4.1 + loudnorm + VTT sprite + R2 yükleme), `scripts/README.md`.
- **Doğrulama:** `verifier` tarafından `npm.cmd run build` (0 hata), 1440×900 masaüstü & 390×844 iPhone canlı tarayıcı testleri (0 konsol hatası), 2 mobil CSS düzeltmesi sonrası tam onay; 10s RTX 4050 örnek testi (78.31 fps, ~609 MB/bölüm, 10 bölüm ~6.1 GB) doğrulandı.
- **Kritik Bulgu:** 10s örnek kare görsel kontrolünde `Deniz Yıldızı Web TV 2.0` kaynağında sağ üstte İbranice TV logosu görüldü; toplu işleme öncesi resmi Türkçe kanal kaynağına geçiş Utku onayına sunuldu.

## 2026-12-25 13:31
- **İş:** Faz 1.5 — Anti-AI Editoryal Sinema Tasarımı (v2) + 2026 Kalite Video Restorasyonu (Buzlu Cam Giderme & Temiz Resmi Türkçe Kaynak).
- **Değişiklikler:**
  - Araştırma & Tasarım (`anti-ai-researcher`, `cinema-ux-researcher`, `design-director`): MUBI / Criterion / Apple TV+ / A24 standartlarında mat ink-lacivert tasarım sistemi (`#090C12`, `#EAE6DF`, `#C5A059`, `Newsreader` + `Inter`), sıfır `backdrop-filter`, sıfır neon glow, sıfır rozet yığını.
  - Uygulama & Doğrulama (`webapp-builder`, `player-builder`, `verifier`): `index.html`, `manifest.webmanifest`, `src/styles/theme.css`, `src/styles/player.css`, `src/main.ts`, `src/player/CinemaPlayer.ts`, `public/episodes.json` yenilendi; `npm.cmd run build` (0 hata), masaüstü 1440×900 & iPhone 390×844 tam görsel/işlevsel doğrulama (0 konsol hatası).
  - Video Restorasyon (`pipeline-engineer`): 10/10 bölüm temiz resmi Türkçe `Deniz Yıldızı` kanalına geçirildi (yabancı logo 0); `realesr-general-x4v3` + S-eğrisi dehaze + film greni eklendi; izlenebilir 10 sn tekli ve yan yana MP4 örnekleri üretildi.
- **Doğrulama:** `compare_2026_before_after.png` ve v2 masaüstü/iPhone ekran görüntüleri görsel olarak doğrulandı.
