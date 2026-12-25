import Hls from 'hls.js';
import type { Episode, PlayerCallbacks } from '../types';
import {
  findThumbnailCue,
  loadVttThumbnails,
  type ThumbnailCue,
} from './vttThumbnails';

const STORAGE_KEYS = {
  volume: 'dy_player_volume',
  muted: 'dy_player_muted',
  eyeComfort: 'dy_player_eye_comfort',
  speed: 'dy_player_speed',
} as const;

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

const ICONS = {
  play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8a1.2 1.2 0 0 1 1.82-1.03l11.4 7.2a1.2 1.2 0 0 1 0 2.06l-11.4 7.2A1.2 1.2 0 0 1 6.5 19.2V4.8Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>`,
  back10: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.2" text-anchor="middle" fill="currentColor" stroke="none" font-size="7.4" font-weight="700" font-family="inherit">10</text></svg>`,
  forward10: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.2" text-anchor="middle" fill="currentColor" stroke="none" font-size="7.4" font-weight="700" font-family="inherit">10</text></svg>`,
  prevEp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5.5" width="2.4" height="13" rx="1"/><path d="M18.3 6.2a1 1 0 0 0-1.54-.84l-8.2 5.8a1 1 0 0 0 0 1.68l8.2 5.8a1 1 0 0 0 1.54-.84V6.2Z"/></svg>`,
  nextEp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.6" y="5.5" width="2.4" height="13" rx="1"/><path d="M5.7 6.2a1 1 0 0 1 1.54-.84l8.2 5.8a1 1 0 0 1 0 1.68l-8.2 5.8a1 1 0 0 1-1.54-.84V6.2Z"/></svg>`,
  volHigh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>`,
  volLow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`,
  volMute: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>`,
  eyeComfort: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6.5 6.5 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  episodes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="M8 10h8"/><path d="M8 14h5"/></svg>`,
  pip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.2"/><rect x="11.5" y="11" width="7.2" height="5.4" rx="1" fill="currentColor" stroke="none"/></svg>`,
  theater: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/></svg>`,
  theaterExit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="6.5" width="15" height="11" rx="2"/><path d="M2 10v4"/><path d="M22 10v4"/></svg>`,
  fullscreen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>`,
  fullscreenExit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`,
  unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.4-2.1"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
  retry: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
} as const;

interface WebkitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
  webkitSupportsPresentationMode?: (
    mode: 'inline' | 'fullscreen' | 'picture-in-picture'
  ) => boolean;
  webkitSetPresentationMode?: (
    mode: 'inline' | 'fullscreen' | 'picture-in-picture'
  ) => void;
  webkitPresentationMode?: 'inline' | 'fullscreen' | 'picture-in-picture';
}

interface WebkitContainerElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const sStr = s.toString().padStart(2, '0');
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${sStr}`;
  }
  return `${m}:${sStr}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function readStorageNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function readStorageBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore private mode / quota errors
  }
}

function isHlsUrl(url: string): boolean {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return clean.endsWith('.m3u8');
}

export class CinemaPlayer {
  private readonly container: HTMLElement;
  private readonly callbacks: PlayerCallbacks;

  private root!: WebkitContainerElement;
  private video!: WebkitVideoElement;
  private stageEl!: HTMLDivElement;
  private spinnerEl!: HTMLDivElement;
  private centerFeedbackEl!: HTMLDivElement;
  private rippleLeftEl!: HTMLDivElement;
  private rippleRightEl!: HTMLDivElement;
  private toastEl!: HTMLDivElement;
  private errorOverlayEl!: HTMLDivElement;
  private errorMsgEl!: HTMLParagraphElement;
  private errorRetryBtn!: HTMLButtonElement;
  private lockOverlayEl!: HTMLDivElement;
  private unlockBtn!: HTMLButtonElement;
  private autoNextEl!: HTMLDivElement;
  private autoNextTitleEl!: HTMLDivElement;
  private autoNextCountEl!: HTMLSpanElement;
  private autoNextBarFillEl!: HTMLDivElement;
  private autoNextNowBtn!: HTMLButtonElement;
  private autoNextCancelBtn!: HTMLButtonElement;

  private topTitleEl!: HTMLDivElement;
  private topSubtitleEl!: HTMLDivElement;
  private nativeFsBtn!: HTMLButtonElement;
  private lockBtn!: HTMLButtonElement;
  private drawerToggleBtn!: HTMLButtonElement;

  private timelineEl!: HTMLDivElement;
  private bufferedEl!: HTMLDivElement;
  private playedEl!: HTMLDivElement;
  private thumbEl!: HTMLDivElement;
  private previewEl!: HTMLDivElement;
  private previewImgEl!: HTMLDivElement;
  private previewTimeEl!: HTMLDivElement;

  private playPauseBtn!: HTMLButtonElement;
  private prevBtn!: HTMLButtonElement;
  private back10Btn!: HTMLButtonElement;
  private forward10Btn!: HTMLButtonElement;
  private nextBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private volumeSlider!: HTMLInputElement;
  private timeDisplayEl!: HTMLSpanElement;

  private speedBtn!: HTMLButtonElement;
  private speedMenuEl!: HTMLDivElement;
  private qualityBtn!: HTMLButtonElement;
  private qualityMenuEl!: HTMLDivElement;
  private eyeComfortBtn!: HTMLButtonElement;
  private pipBtn!: HTMLButtonElement;
  private theaterBtn!: HTMLButtonElement;
  private fullscreenBtn!: HTMLButtonElement;

  private drawerBackdropEl!: HTMLDivElement;
  private drawerEl!: HTMLDivElement;
  private drawerListEl!: HTMLDivElement;
  private drawerCloseBtn!: HTMLButtonElement;
  private controlsEl!: HTMLDivElement;

  private hls: Hls | null = null;
  private currentEpisode: Episode | null = null;
  private allEpisodes: Episode[] = [];
  private thumbnails: ThumbnailCue[] = [];
  private vttAbortController: AbortController | null = null;

  private isDestroyed = false;
  private isTheater = false;
  private isImmersiveFs = false;
  private isLocked = false;
  private isDrawerOpen = false;
  private isScrubbing = false;
  private isHoveringControls = false;
  private openMenu: 'speed' | 'quality' | null = null;

  private eyeComfort: boolean;
  private savedVolume: number;
  private savedMuted: boolean;
  private playbackRate: number;

  private lastReportedTime = -1;
  private pendingStartTime = 0;
  private networkRecoverAttempts = 0;
  private mediaRecoverAttempts = 0;

  private controlsHideTimer: number | null = null;
  private toastTimer: number | null = null;
  private unlockFadeTimer: number | null = null;
  private centerFeedbackTimer: number | null = null;
  private rippleLeftTimer: number | null = null;
  private rippleRightTimer: number | null = null;
  private autoNextInterval: number | null = null;
  private autoNextSecondsLeft = 0;

  private lastTapTime = 0;
  private lastTapZone: 'left' | 'center' | 'right' | null = null;
  private accumulatedSeek = 0;
  private singleTapTimer: number | null = null;

  private readonly handleKeyDownBound: (e: KeyboardEvent) => void;
  private readonly handleFullscreenChangeBound: () => void;
  private readonly handleDocumentClickBound: (e: MouseEvent) => void;

  constructor(container: HTMLElement, callbacks: PlayerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.savedVolume = Math.min(1, Math.max(0, readStorageNumber(STORAGE_KEYS.volume, 0.9)));
    this.savedMuted = readStorageBool(STORAGE_KEYS.muted, false);
    this.eyeComfort = readStorageBool(STORAGE_KEYS.eyeComfort, false);
    const storedSpeed = readStorageNumber(STORAGE_KEYS.speed, 1);
    this.playbackRate = (PLAYBACK_SPEEDS as readonly number[]).includes(storedSpeed)
      ? storedSpeed
      : 1;

    this.handleKeyDownBound = this.handleKeyDown.bind(this);
    this.handleFullscreenChangeBound = this.handleFullscreenChange.bind(this);
    this.handleDocumentClickBound = this.handleDocumentClick.bind(this);

    this.renderShell();
    this.bindEvents();
    this.applyInitialPreferences();
  }

  public loadEpisode(episode: Episode, startTime: number, allEpisodes: Episode[]): void {
    if (this.isDestroyed) return;

    this.cancelAutoNext();
    this.closeMenus();
    this.hideError();

    this.currentEpisode = episode;
    this.allEpisodes = allEpisodes;
    this.pendingStartTime = Number.isFinite(startTime) && startTime > 0 ? startTime : 0;
    this.lastReportedTime = -1;
    this.networkRecoverAttempts = 0;
    this.mediaRecoverAttempts = 0;

    // Update header & badges
    this.topTitleEl.textContent = `${episode.season}. Sezon ${episode.episode}. Bölüm — ${episode.title}`;
    this.topSubtitleEl.textContent = episode.subtitle ?? '';
    this.topSubtitleEl.hidden = !episode.subtitle;
    this.qualityBtn.textContent = episode.quality || 'HD';
    this.updatePrevNextState();
    this.renderEpisodeDrawer();

    // Update poster
    if (episode.posterUrl) {
      this.video.poster = episode.posterUrl;
    } else {
      this.video.removeAttribute('poster');
    }

    // Load VTT thumbnails in background
    this.thumbnails = [];
    if (this.vttAbortController) {
      this.vttAbortController.abort();
      this.vttAbortController = null;
    }
    if (episode.thumbnailsVtt) {
      this.vttAbortController = new AbortController();
      void loadVttThumbnails(episode.thumbnailsVtt, this.vttAbortController.signal).then(
        (cues) => {
          if (!this.isDestroyed && this.currentEpisode?.id === episode.id) {
            this.thumbnails = cues;
          }
        }
      );
    }

    // Tear down previous HLS instance
    this.destroyHls();
    this.renderQualityMenu([]);

    // Handle placeholder / missing stream gracefully
    if (!episode.streamUrl || episode.streamUrl.trim() === '') {
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
      this.setLoading(false);
      this.updateTimeUI(0, episode.duration || 0);
      this.showError(
        'Bu bölümün video akışı henüz eklenmedi. Hazır olduğunda burada anında izleyebilirsin.',
        false
      );
      return;
    }

    this.setLoading(true);
    this.showControls();

    const url = episode.streamUrl.trim();
    if (isHlsUrl(url) && this.video.canPlayType('application/vnd.apple.mpegurl')) {
      // iOS / Safari native HLS takes priority for best battery, AirPlay & PiP support
      this.attachDirectSource(url);
    } else if (isHlsUrl(url) && Hls.isSupported()) {
      this.attachHls(url);
    } else {
      this.attachDirectSource(url);
    }
  }

  public destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    this.destroyHls();
    if (this.vttAbortController) {
      this.vttAbortController.abort();
      this.vttAbortController = null;
    }

    this.clearTimer(this.controlsHideTimer);
    this.clearTimer(this.toastTimer);
    this.clearTimer(this.unlockFadeTimer);
    this.clearTimer(this.centerFeedbackTimer);
    this.clearTimer(this.rippleLeftTimer);
    this.clearTimer(this.rippleRightTimer);
    this.clearTimer(this.singleTapTimer);
    this.cancelAutoNext();

    document.removeEventListener('keydown', this.handleKeyDownBound);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChangeBound);
    document.removeEventListener('webkitfullscreenchange', this.handleFullscreenChangeBound);
    document.removeEventListener('click', this.handleDocumentClickBound);
    document.body.classList.remove('cp-body-locked');

    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();

    this.container.innerHTML = '';
  }

  private renderShell(): void {
    this.container.innerHTML = `
      <div class="cp-root" tabindex="0" role="region" aria-label="Deniz Yıldızı HD Video Oynatıcı">
        <div class="cp-stage">
          <video class="cp-video" playsinline webkit-playsinline x-webkit-airplay="allow" preload="metadata" crossorigin="anonymous"></video>

          <div class="cp-gradient-top" aria-hidden="true"></div>
          <div class="cp-gradient-bottom" aria-hidden="true"></div>

          <div class="cp-spinner" aria-hidden="true">
            <div class="cp-spinner-ring"></div>
          </div>

          <div class="cp-center-feedback" aria-hidden="true"></div>
          <div class="cp-ripple cp-ripple-left" aria-hidden="true"></div>
          <div class="cp-ripple cp-ripple-right" aria-hidden="true"></div>
          <div class="cp-toast" role="status" aria-live="polite"></div>

          <div class="cp-error-overlay" hidden>
            <div class="cp-error-card">
              <p class="cp-error-msg"></p>
              <button type="button" class="cp-btn-primary cp-error-retry">
                ${ICONS.retry}
                <span>Tekrar Dene</span>
              </button>
            </div>
          </div>

          <div class="cp-autonext-overlay" hidden>
            <div class="cp-autonext-card">
              <div class="cp-autonext-label">Sonraki bölüm başlıyor… <span class="cp-autonext-count">5</span> sn</div>
              <div class="cp-autonext-title"></div>
              <div class="cp-autonext-bar"><div class="cp-autonext-bar-fill"></div></div>
              <div class="cp-autonext-actions">
                <button type="button" class="cp-btn-primary cp-autonext-now">Şimdi İzle</button>
                <button type="button" class="cp-btn-ghost cp-autonext-cancel">İptal</button>
              </div>
            </div>
          </div>

          <div class="cp-lock-overlay" hidden>
            <button type="button" class="cp-unlock-btn" aria-label="Ekran kilidini aç">
              ${ICONS.unlock}
              <span>Kilidi Aç</span>
            </button>
          </div>
        </div>

        <div class="cp-topbar">
          <div class="cp-title-wrap">
            <div class="cp-ep-title"></div>
            <div class="cp-ep-subtitle" hidden></div>
          </div>
          <div class="cp-top-actions">
            <button type="button" class="cp-pill-btn cp-native-fs-btn" title="iOS Yerel Tam Ekran" aria-label="iOS Yerel Tam Ekran" hidden>
              iOS Tam Ekran
            </button>
            <button type="button" class="cp-icon-btn cp-lock-btn" title="Ekran Kilidi (Dokunmaları kilitle)" aria-label="Ekran Kilidi">
              ${ICONS.lock}
            </button>
            <button type="button" class="cp-icon-btn cp-drawer-btn" title="Bölümler" aria-label="Bölüm Listesi">
              ${ICONS.episodes}
              <span class="cp-btn-label">Bölümler</span>
            </button>
          </div>
        </div>

        <div class="cp-controls">
          <div class="cp-timeline-wrap">
            <div class="cp-preview" hidden>
              <div class="cp-preview-img" hidden></div>
              <div class="cp-preview-time">0:00</div>
            </div>
            <div class="cp-timeline" role="slider" aria-label="Video zaman çizelgesi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
              <div class="cp-track">
                <div class="cp-buffered"></div>
                <div class="cp-played"></div>
                <div class="cp-thumb"></div>
              </div>
            </div>
          </div>

          <div class="cp-controls-row">
            <div class="cp-controls-left">
              <button type="button" class="cp-icon-btn cp-play-btn" title="Oynat / Duraklat (Space)" aria-label="Oynat">
                ${ICONS.play}
              </button>
              <button type="button" class="cp-icon-btn cp-prev-btn" title="Önceki Bölüm" aria-label="Önceki Bölüm">
                ${ICONS.prevEp}
              </button>
              <button type="button" class="cp-icon-btn cp-back10-btn" title="10 saniye geri (J / ←)" aria-label="10 saniye geri">
                ${ICONS.back10}
              </button>
              <button type="button" class="cp-icon-btn cp-fwd10-btn" title="10 saniye ileri (L / →)" aria-label="10 saniye ileri">
                ${ICONS.forward10}
              </button>
              <button type="button" class="cp-icon-btn cp-next-btn" title="Sonraki Bölüm (N)" aria-label="Sonraki Bölüm">
                ${ICONS.nextEp}
              </button>

              <div class="cp-volume-group">
                <button type="button" class="cp-icon-btn cp-mute-btn" title="Sesi Kapat / Aç (M)" aria-label="Sesi Kapat">
                  ${ICONS.volHigh}
                </button>
                <input type="range" class="cp-volume-slider" min="0" max="1" step="0.02" value="0.9" aria-label="Ses seviyesi" />
              </div>

              <span class="cp-time-display">0:00 / 0:00</span>
            </div>

            <div class="cp-controls-right">
              <div class="cp-menu-anchor">
                <button type="button" class="cp-pill-btn cp-speed-btn" title="Oynatma Hızı" aria-label="Oynatma Hızı" aria-haspopup="menu" aria-expanded="false">
                  1x
                </button>
                <div class="cp-popover cp-speed-menu" role="menu" hidden></div>
              </div>

              <div class="cp-menu-anchor">
                <button type="button" class="cp-pill-btn cp-quality-btn" title="Görüntü Kalitesi" aria-label="Görüntü Kalitesi" aria-haspopup="menu" aria-expanded="false">
                  HD
                </button>
                <div class="cp-popover cp-quality-menu" role="menu" hidden></div>
              </div>

              <button type="button" class="cp-icon-btn cp-eye-btn" title="Göz Koruma / Gece Filtresi" aria-label="Göz Koruma Modu" aria-pressed="false">
                ${ICONS.eyeComfort}
              </button>

              <button type="button" class="cp-icon-btn cp-pip-btn" title="Küçük Pencere (P)" aria-label="Resim İçinde Resim">
                ${ICONS.pip}
              </button>

              <button type="button" class="cp-icon-btn cp-theater-btn" title="Sinema Modu (C)" aria-label="Sinema Modu" aria-pressed="false">
                ${ICONS.theater}
              </button>

              <button type="button" class="cp-icon-btn cp-fs-btn" title="Tam Ekran (F)" aria-label="Tam Ekran">
                ${ICONS.fullscreen}
              </button>
            </div>
          </div>
        </div>

        <div class="cp-drawer-backdrop" hidden></div>
        <aside class="cp-drawer" aria-label="Bölümler" aria-hidden="true">
          <div class="cp-drawer-header">
            <span class="cp-drawer-title">Bölümler</span>
            <button type="button" class="cp-icon-btn cp-drawer-close" aria-label="Bölüm listesini kapat">
              ${ICONS.close}
            </button>
          </div>
          <div class="cp-drawer-list"></div>
        </aside>
      </div>
    `;

    const q = <T extends HTMLElement>(sel: string): T =>
      this.container.querySelector(sel) as T;

    this.root = q<WebkitContainerElement>('.cp-root');
    this.video = q<WebkitVideoElement>('.cp-video');
    this.stageEl = q<HTMLDivElement>('.cp-stage');
    this.spinnerEl = q<HTMLDivElement>('.cp-spinner');
    this.centerFeedbackEl = q<HTMLDivElement>('.cp-center-feedback');
    this.rippleLeftEl = q<HTMLDivElement>('.cp-ripple-left');
    this.rippleRightEl = q<HTMLDivElement>('.cp-ripple-right');
    this.toastEl = q<HTMLDivElement>('.cp-toast');
    this.errorOverlayEl = q<HTMLDivElement>('.cp-error-overlay');
    this.errorMsgEl = q<HTMLParagraphElement>('.cp-error-msg');
    this.errorRetryBtn = q<HTMLButtonElement>('.cp-error-retry');
    this.lockOverlayEl = q<HTMLDivElement>('.cp-lock-overlay');
    this.unlockBtn = q<HTMLButtonElement>('.cp-unlock-btn');
    this.autoNextEl = q<HTMLDivElement>('.cp-autonext-overlay');
    this.autoNextTitleEl = q<HTMLDivElement>('.cp-autonext-title');
    this.autoNextCountEl = q<HTMLSpanElement>('.cp-autonext-count');
    this.autoNextBarFillEl = q<HTMLDivElement>('.cp-autonext-bar-fill');
    this.autoNextNowBtn = q<HTMLButtonElement>('.cp-autonext-now');
    this.autoNextCancelBtn = q<HTMLButtonElement>('.cp-autonext-cancel');

    this.topTitleEl = q<HTMLDivElement>('.cp-ep-title');
    this.topSubtitleEl = q<HTMLDivElement>('.cp-ep-subtitle');
    this.nativeFsBtn = q<HTMLButtonElement>('.cp-native-fs-btn');
    this.lockBtn = q<HTMLButtonElement>('.cp-lock-btn');
    this.drawerToggleBtn = q<HTMLButtonElement>('.cp-drawer-btn');

    this.timelineEl = q<HTMLDivElement>('.cp-timeline');
    this.bufferedEl = q<HTMLDivElement>('.cp-buffered');
    this.playedEl = q<HTMLDivElement>('.cp-played');
    this.thumbEl = q<HTMLDivElement>('.cp-thumb');
    this.previewEl = q<HTMLDivElement>('.cp-preview');
    this.previewImgEl = q<HTMLDivElement>('.cp-preview-img');
    this.previewTimeEl = q<HTMLDivElement>('.cp-preview-time');

    this.playPauseBtn = q<HTMLButtonElement>('.cp-play-btn');
    this.prevBtn = q<HTMLButtonElement>('.cp-prev-btn');
    this.back10Btn = q<HTMLButtonElement>('.cp-back10-btn');
    this.forward10Btn = q<HTMLButtonElement>('.cp-fwd10-btn');
    this.nextBtn = q<HTMLButtonElement>('.cp-next-btn');
    this.muteBtn = q<HTMLButtonElement>('.cp-mute-btn');
    this.volumeSlider = q<HTMLInputElement>('.cp-volume-slider');
    this.timeDisplayEl = q<HTMLSpanElement>('.cp-time-display');

    this.speedBtn = q<HTMLButtonElement>('.cp-speed-btn');
    this.speedMenuEl = q<HTMLDivElement>('.cp-speed-menu');
    this.qualityBtn = q<HTMLButtonElement>('.cp-quality-btn');
    this.qualityMenuEl = q<HTMLDivElement>('.cp-quality-menu');
    this.eyeComfortBtn = q<HTMLButtonElement>('.cp-eye-btn');
    this.pipBtn = q<HTMLButtonElement>('.cp-pip-btn');
    this.theaterBtn = q<HTMLButtonElement>('.cp-theater-btn');
    this.fullscreenBtn = q<HTMLButtonElement>('.cp-fs-btn');

    this.drawerBackdropEl = q<HTMLDivElement>('.cp-drawer-backdrop');
    this.drawerEl = q<HTMLDivElement>('.cp-drawer');
    this.drawerListEl = q<HTMLDivElement>('.cp-drawer-list');
    this.drawerCloseBtn = q<HTMLButtonElement>('.cp-drawer-close');
    this.controlsEl = q<HTMLDivElement>('.cp-controls');

    // Enforce inline playback attributes programmatically for iOS Safari
    this.video.playsInline = true;
    this.video.setAttribute('playsinline', '');
    this.video.setAttribute('webkit-playsinline', '');
    this.video.setAttribute('x-webkit-airplay', 'allow');

    // Show optional native iOS fullscreen button only when webkitEnterFullscreen exists and standard container fullscreen does not
    const hasContainerFs = Boolean(this.root.requestFullscreen || this.root.webkitRequestFullscreen);
    if (!hasContainerFs && typeof this.video.webkitEnterFullscreen === 'function') {
      this.nativeFsBtn.hidden = false;
    }

    // Hide PiP button only if neither Standard PiP nor iOS Safari PresentationMode PiP is supported
    const standardPip =
      typeof document.pictureInPictureEnabled === 'boolean' &&
      document.pictureInPictureEnabled &&
      typeof this.video.requestPictureInPicture === 'function';
    const webkitPip =
      typeof this.video.webkitSupportsPresentationMode === 'function' &&
      this.video.webkitSupportsPresentationMode('picture-in-picture');
    if (!standardPip && !webkitPip) {
      this.pipBtn.hidden = true;
    }

    this.renderSpeedMenu();
  }

  private applyInitialPreferences(): void {
    this.video.volume = this.savedVolume;
    this.video.muted = this.savedMuted;
    this.video.playbackRate = this.playbackRate;
    this.updateVolumeUI();
    this.updateEyeComfortUI();
    this.speedBtn.textContent = `${this.playbackRate}x`;
  }

  private bindEvents(): void {
    // Video lifecycle events
    this.video.addEventListener('play', () => {
      this.cancelAutoNext();
      this.updatePlayPauseUI();
      this.scheduleControlsHide();
    });
    this.video.addEventListener('pause', () => {
      this.updatePlayPauseUI();
      this.showControls();
      this.reportProgress(true);
    });
    this.video.addEventListener('waiting', () => this.setLoading(true));
    this.video.addEventListener('canplay', () => this.setLoading(false));
    this.video.addEventListener('playing', () => {
      this.setLoading(false);
      this.hideError();
    });
    this.video.addEventListener('loadedmetadata', () => {
      this.video.playbackRate = this.playbackRate;
      if (this.pendingStartTime > 0 && Number.isFinite(this.video.duration)) {
        const clamped = Math.min(this.pendingStartTime, Math.max(0, this.video.duration - 2));
        if (clamped > 0 && Math.abs(this.video.currentTime - clamped) > 1.5) {
          this.video.currentTime = clamped;
        }
        this.pendingStartTime = 0;
      }
      this.updateTimeUI(this.video.currentTime, this.getEffectiveDuration());
    });
    this.video.addEventListener('timeupdate', () => {
      if (!this.isScrubbing) {
        this.updateTimeUI(this.video.currentTime, this.getEffectiveDuration());
      }
      this.reportProgress(false);
    });
    this.video.addEventListener('seeked', () => {
      this.updateTimeUI(this.video.currentTime, this.getEffectiveDuration());
      this.reportProgress(true);
    });
    this.video.addEventListener('progress', () => this.updateBufferedUI());
    this.video.addEventListener('volumechange', () => this.updateVolumeUI());
    this.video.addEventListener('ended', () => this.handleEpisodeEnded());
    this.video.addEventListener('error', () => {
      if (!this.hls && this.currentEpisode?.streamUrl) {
        this.setLoading(false);
        this.showError('Video yüklenirken bir hata oluştu. Bağlantını kontrol edip tekrar dene.', true);
      }
    });

    // Stage click & mobile double-tap seek
    this.stageEl.addEventListener('pointerup', (e: PointerEvent) => {
      if (this.isLocked) return;
      const target = e.target as HTMLElement;
      if (
        target.closest('.cp-error-overlay') ||
        target.closest('.cp-autonext-overlay') ||
        target.closest('.cp-lock-overlay')
      ) {
        return;
      }
      if (this.openMenu) {
        this.closeMenus();
        return;
      }
      if (this.isDrawerOpen) {
        this.setDrawerOpen(false);
        return;
      }

      const rect = this.stageEl.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const zone: 'left' | 'center' | 'right' =
        relX < 0.34 ? 'left' : relX > 0.66 ? 'right' : 'center';

      if (e.pointerType === 'touch') {
        const now = Date.now();
        if (zone !== 'center' && this.lastTapZone === zone && now - this.lastTapTime < 340) {
          this.clearTimer(this.singleTapTimer);
          this.lastTapTime = now;
          const delta = zone === 'left' ? -10 : 10;
          this.accumulatedSeek =
            Math.sign(this.accumulatedSeek) === Math.sign(delta)
              ? this.accumulatedSeek + delta
              : delta;
          this.seekBy(delta, false);
          this.showRipple(zone, this.accumulatedSeek);
        } else {
          this.lastTapTime = now;
          this.lastTapZone = zone;
          this.accumulatedSeek = 0;
          this.clearTimer(this.singleTapTimer);
          this.singleTapTimer = window.setTimeout(() => {
            if (this.root.classList.contains('cp-controls-hidden')) {
              this.showControls();
            } else if (!this.video.paused) {
              this.hideControls();
            } else {
              this.togglePlayPause(true);
            }
          }, 260);
        }
      } else if (e.button === 0) {
        this.togglePlayPause(true);
      }
    });

    // Mouse activity shows controls
    this.root.addEventListener('mousemove', () => {
      if (!this.isLocked) {
        this.showControls();
      }
    });
    this.root.addEventListener('mouseleave', () => {
      this.isHoveringControls = false;
      if (!this.video.paused && !this.openMenu && !this.isDrawerOpen && !this.isScrubbing) {
        this.scheduleControlsHide(800);
      }
    });

    this.controlsEl.addEventListener('mouseenter', () => {
      this.isHoveringControls = true;
      this.clearTimer(this.controlsHideTimer);
    });
    this.controlsEl.addEventListener('mouseleave', () => {
      this.isHoveringControls = false;
      this.scheduleControlsHide();
    });

    // Playback buttons
    this.playPauseBtn.addEventListener('click', () => this.togglePlayPause(false));
    this.back10Btn.addEventListener('click', () => {
      this.seekBy(-10, true);
      this.showRipple('left', -10);
    });
    this.forward10Btn.addEventListener('click', () => {
      this.seekBy(10, true);
      this.showRipple('right', 10);
    });
    this.prevBtn.addEventListener('click', () => this.goToAdjacentEpisode(-1));
    this.nextBtn.addEventListener('click', () => this.goToAdjacentEpisode(1));

    // Volume
    this.muteBtn.addEventListener('click', () => this.toggleMute());
    this.volumeSlider.addEventListener('input', () => {
      const val = Number(this.volumeSlider.value);
      this.setVolume(val);
    });

    // Speed & Quality menus
    this.speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMenu('speed');
    });
    this.qualityBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleMenu('quality');
    });

    // Eye comfort, PiP, Theater, Fullscreen, Optional Native iOS Fullscreen
    this.eyeComfortBtn.addEventListener('click', () => this.toggleEyeComfort());
    this.pipBtn.addEventListener('click', () => void this.togglePiP());
    this.theaterBtn.addEventListener('click', () => this.toggleTheater());
    this.fullscreenBtn.addEventListener('click', () => void this.toggleFullscreen());
    this.nativeFsBtn.addEventListener('click', () => {
      if (typeof this.video.webkitEnterFullscreen === 'function') {
        try {
          if (this.isImmersiveFs) {
            this.setImmersiveFullscreen(false);
          }
          this.video.webkitEnterFullscreen();
        } catch {
          this.showToast('iOS yerel tam ekran şu an açılamadı');
        }
      }
    });

    // Screen lock
    this.lockBtn.addEventListener('click', () => this.setLocked(true));
    this.lockOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.lockOverlayEl) {
        this.revealUnlockButton();
      }
    });
    this.unlockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setLocked(false);
    });

    // Drawer
    this.drawerToggleBtn.addEventListener('click', () => this.setDrawerOpen(!this.isDrawerOpen));
    this.drawerCloseBtn.addEventListener('click', () => this.setDrawerOpen(false));
    this.drawerBackdropEl.addEventListener('click', () => this.setDrawerOpen(false));

    // Retry & Auto-Next
    this.errorRetryBtn.addEventListener('click', () => {
      if (this.currentEpisode) {
        const resumeAt = this.video.currentTime > 0 ? this.video.currentTime : this.pendingStartTime;
        this.loadEpisode(this.currentEpisode, resumeAt, this.allEpisodes);
      }
    });
    this.autoNextNowBtn.addEventListener('click', () => {
      const next = this.getAdjacentEpisode(1);
      this.cancelAutoNext();
      if (next) {
        this.callbacks.onSelectEpisode(next.id);
      }
    });
    this.autoNextCancelBtn.addEventListener('click', () => this.cancelAutoNext());

    // Timeline scrubbing (pointer events support both mouse & touch)
    this.timelineEl.addEventListener('pointerdown', (e: PointerEvent) => {
      if (this.isLocked) return;
      e.preventDefault();
      this.isScrubbing = true;
      this.timelineEl.setPointerCapture(e.pointerId);
      this.root.classList.add('cp-scrubbing');
      this.scrubToClientX(e.clientX, true);
    });
    this.timelineEl.addEventListener('pointermove', (e: PointerEvent) => {
      if (this.isScrubbing) {
        this.scrubToClientX(e.clientX, true);
      } else if (e.pointerType !== 'touch') {
        this.updatePreviewAtClientX(e.clientX);
      }
    });
    this.timelineEl.addEventListener('pointerup', (e: PointerEvent) => {
      if (!this.isScrubbing) return;
      this.isScrubbing = false;
      this.root.classList.remove('cp-scrubbing');
      if (this.timelineEl.hasPointerCapture(e.pointerId)) {
        this.timelineEl.releasePointerCapture(e.pointerId);
      }
      this.scrubToClientX(e.clientX, true);
      this.previewEl.hidden = true;
      this.scheduleControlsHide();
    });
    this.timelineEl.addEventListener('pointerleave', () => {
      if (!this.isScrubbing) {
        this.previewEl.hidden = true;
      }
    });

    // Global listeners
    document.addEventListener('keydown', this.handleKeyDownBound);
    document.addEventListener('fullscreenchange', this.handleFullscreenChangeBound);
    document.addEventListener('webkitfullscreenchange', this.handleFullscreenChangeBound);
    document.addEventListener('click', this.handleDocumentClickBound);
  }

  private attachHls(url: string): void {
    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      backBufferLength: 90,
      maxBufferLength: 30,
      startPosition: this.pendingStartTime > 0 ? this.pendingStartTime : -1,
    });
    this.hls = hls;

    hls.loadSource(url);
    hls.attachMedia(this.video);

    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      if (this.isDestroyed) return;
      this.renderQualityMenu(
        data.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height,
          bitrate: lvl.bitrate,
        }))
      );
      this.video.playbackRate = this.playbackRate;
      if (this.pendingStartTime > 0 && Number.isFinite(this.video.duration)) {
        const clamped = Math.min(this.pendingStartTime, Math.max(0, this.video.duration - 2));
        if (clamped > 0 && Math.abs(this.video.currentTime - clamped) > 1.5) {
          this.video.currentTime = clamped;
        }
        this.pendingStartTime = 0;
      }
      void this.video.play().catch(() => {
        // Autoplay blocked by browser policy; controls stay visible for manual play
        this.setLoading(false);
        this.showControls();
      });
    });

    hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
      if (!this.hls) return;
      const lvl = this.hls.levels[data.level];
      if (lvl && lvl.height > 0 && this.hls.autoLevelEnabled) {
        this.qualityBtn.textContent = `Oto (${lvl.height}p)`;
      }
    });

    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal || this.isDestroyed) return;

      if (data.type === Hls.ErrorTypes.NETWORK_ERROR && this.networkRecoverAttempts < 3) {
        this.networkRecoverAttempts += 1;
        this.showToast(`Bağlantı yenileniyor… (${this.networkRecoverAttempts}/3)`);
        window.setTimeout(() => {
          if (this.hls === hls && !this.isDestroyed) {
            hls.startLoad();
          }
        }, 1000 * this.networkRecoverAttempts);
      } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && this.mediaRecoverAttempts < 2) {
        this.mediaRecoverAttempts += 1;
        if (this.mediaRecoverAttempts === 2) {
          hls.swapAudioCodec();
        }
        hls.recoverMediaError();
      } else {
        this.setLoading(false);
        this.destroyHls();
        this.showError(
          'Video akışı yüklenemedi. İnternet bağlantını kontrol edip tekrar deneyebilirsin.',
          true
        );
      }
    });
  }

  private attachDirectSource(url: string): void {
    this.video.src = url;
    this.video.load();
    void this.video.play().catch(() => {
      this.setLoading(false);
      this.showControls();
    });
  }

  private destroyHls(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  private togglePlayPause(showCenterIcon: boolean): void {
    if (!this.currentEpisode?.streamUrl) return;
    if (this.video.paused || this.video.ended) {
      void this.video.play().catch(() => {
        this.showToast('Oynatmak için tekrar dokun');
      });
      if (showCenterIcon) this.showCenterFeedback(ICONS.play);
    } else {
      this.video.pause();
      if (showCenterIcon) this.showCenterFeedback(ICONS.pause);
    }
  }

  private seekBy(deltaSeconds: number, showToastLabel: boolean): void {
    const dur = this.getEffectiveDuration();
    if (!Number.isFinite(dur) || dur <= 0) return;
    const nextTime = Math.min(dur, Math.max(0, this.video.currentTime + deltaSeconds));
    this.video.currentTime = nextTime;
    this.updateTimeUI(nextTime, dur);
    this.showControls();
    if (showToastLabel) {
      this.showToast(deltaSeconds > 0 ? `+${deltaSeconds} sn` : `${deltaSeconds} sn`);
    }
  }

  private scrubToClientX(clientX: number, commitSeek: boolean): void {
    const rect = this.timelineEl.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const dur = this.getEffectiveDuration();
    if (!Number.isFinite(dur) || dur <= 0) return;

    const targetTime = ratio * dur;
    this.updateTimeUI(targetTime, dur);
    this.updatePreviewAtRatio(ratio, targetTime, rect.width);

    if (commitSeek) {
      this.video.currentTime = targetTime;
    }
  }

  private updatePreviewAtClientX(clientX: number): void {
    const dur = this.getEffectiveDuration();
    if (!Number.isFinite(dur) || dur <= 0) {
      this.previewEl.hidden = true;
      return;
    }
    const rect = this.timelineEl.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    this.updatePreviewAtRatio(ratio, ratio * dur, rect.width);
  }

  private updatePreviewAtRatio(ratio: number, time: number, trackWidth: number): void {
    this.previewTimeEl.textContent = formatTime(time);

    const cue = findThumbnailCue(this.thumbnails, time);
    if (cue) {
      this.previewImgEl.hidden = false;
      this.previewImgEl.style.backgroundImage = `url("${cue.url}")`;
      if (
        cue.x !== undefined &&
        cue.y !== undefined &&
        cue.w !== undefined &&
        cue.h !== undefined
      ) {
        this.previewImgEl.style.width = `${cue.w}px`;
        this.previewImgEl.style.height = `${cue.h}px`;
        this.previewImgEl.style.backgroundPosition = `-${cue.x}px -${cue.y}px`;
        this.previewImgEl.style.backgroundSize = 'auto';
      } else {
        this.previewImgEl.style.width = '160px';
        this.previewImgEl.style.height = '90px';
        this.previewImgEl.style.backgroundPosition = 'center';
        this.previewImgEl.style.backgroundSize = 'cover';
      }
    } else {
      this.previewImgEl.hidden = true;
    }

    this.previewEl.hidden = false;
    const previewWidth = this.previewEl.offsetWidth || (cue ? 164 : 64);
    const half = previewWidth / 2;
    const rawLeft = ratio * trackWidth;
    const clampedLeft = Math.min(Math.max(half, rawLeft), Math.max(half, trackWidth - half));
    this.previewEl.style.left = `${clampedLeft}px`;
  }

  private setVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.video.volume = clamped;
    this.video.muted = clamped === 0;
    this.savedVolume = clamped > 0 ? clamped : this.savedVolume;
    this.savedMuted = this.video.muted;
    writeStorage(STORAGE_KEYS.volume, String(this.savedVolume));
    writeStorage(STORAGE_KEYS.muted, String(this.savedMuted));
    this.updateVolumeUI();
  }

  private toggleMute(): void {
    if (this.video.muted || this.video.volume === 0) {
      this.video.muted = false;
      if (this.video.volume === 0) {
        this.video.volume = this.savedVolume > 0 ? this.savedVolume : 0.8;
      }
      this.savedMuted = false;
      this.showToast(`Ses: %${Math.round(this.video.volume * 100)}`);
    } else {
      this.video.muted = true;
      this.savedMuted = true;
      this.showToast('Sessiz');
    }
    writeStorage(STORAGE_KEYS.muted, String(this.savedMuted));
    this.updateVolumeUI();
  }

  private toggleEyeComfort(): void {
    this.eyeComfort = !this.eyeComfort;
    writeStorage(STORAGE_KEYS.eyeComfort, String(this.eyeComfort));
    this.updateEyeComfortUI();
    this.showToast(
      this.eyeComfort ? 'Göz Koruma Modu Açık (Gece Filtresi)' : 'Göz Koruma Modu Kapalı'
    );
  }

  private updateEyeComfortUI(): void {
    this.video.classList.toggle('cp-eye-comfort', this.eyeComfort);
    this.eyeComfortBtn.classList.toggle('cp-active', this.eyeComfort);
    this.eyeComfortBtn.setAttribute('aria-pressed', String(this.eyeComfort));
  }

  private async togglePiP(): Promise<void> {
    try {
      if (
        typeof this.video.webkitSupportsPresentationMode === 'function' &&
        this.video.webkitSupportsPresentationMode('picture-in-picture') &&
        typeof this.video.webkitSetPresentationMode === 'function'
      ) {
        const nextMode =
          this.video.webkitPresentationMode === 'picture-in-picture'
            ? 'inline'
            : 'picture-in-picture';
        this.video.webkitSetPresentationMode(nextMode);
        return;
      }

      if (!document.pictureInPictureEnabled) return;
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await this.video.requestPictureInPicture();
      }
    } catch {
      this.showToast('Küçük pencere şu an açılamadı');
    }
  }

  private toggleTheater(): void {
    this.isTheater = !this.isTheater;
    this.root.classList.toggle('cp-theater', this.isTheater);
    this.theaterBtn.classList.toggle('cp-active', this.isTheater);
    this.theaterBtn.setAttribute('aria-pressed', String(this.isTheater));
    this.theaterBtn.innerHTML = this.isTheater ? ICONS.theaterExit : ICONS.theater;
    this.theaterBtn.title = this.isTheater ? 'Normal Görünüm (C)' : 'Sinema Modu (C)';
    this.callbacks.onToggleTheater?.(this.isTheater);
  }

  private async toggleFullscreen(): Promise<void> {
    if (this.isImmersiveFs) {
      this.setImmersiveFullscreen(false);
      return;
    }

    const isNativeFs = Boolean(
      document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement
    );

    if (isNativeFs) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else {
          (document as Document & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.();
        }
      } catch {
        // Ignore exit errors
      }
      return;
    }

    // Prefer standard container Fullscreen API when available; on iPhone Safari (where container
    // fullscreen is unsupported), use CSS Immersive Fullscreen (100dvw x 100dvh + safe-area)
    // so Eye Comfort, Screen Lock, Episode Drawer and double-tap seek stay active.
    if (this.root.requestFullscreen) {
      try {
        await this.root.requestFullscreen();
        return;
      } catch {
        this.setImmersiveFullscreen(true);
        return;
      }
    }

    if (this.root.webkitRequestFullscreen) {
      try {
        await this.root.webkitRequestFullscreen();
        return;
      } catch {
        this.setImmersiveFullscreen(true);
        return;
      }
    }

    this.setImmersiveFullscreen(true);
  }

  private setImmersiveFullscreen(active: boolean): void {
    this.isImmersiveFs = active;
    this.root.classList.toggle('cp-ios-fullscreen', active);
    this.root.classList.toggle('cp-fullscreen', active);
    document.body.classList.toggle('cp-body-locked', active);
    this.fullscreenBtn.innerHTML = active ? ICONS.fullscreenExit : ICONS.fullscreen;
    this.fullscreenBtn.title = active ? 'Tam Ekrandan Çık (F)' : 'Tam Ekran (F)';
  }

  private handleFullscreenChange(): void {
    const isFs = Boolean(
      this.isImmersiveFs ||
        document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement
    );
    this.root.classList.toggle('cp-fullscreen', isFs);
    this.fullscreenBtn.innerHTML = isFs ? ICONS.fullscreenExit : ICONS.fullscreen;
    this.fullscreenBtn.title = isFs ? 'Tam Ekrandan Çık (F)' : 'Tam Ekran (F)';
  }

  private setLocked(locked: boolean): void {
    this.isLocked = locked;
    this.root.classList.toggle('cp-locked', locked);
    this.lockOverlayEl.hidden = !locked;
    if (locked) {
      this.closeMenus();
      this.setDrawerOpen(false);
      this.revealUnlockButton();
      this.showToast('Ekran kilitlendi');
    } else {
      this.clearTimer(this.unlockFadeTimer);
      this.showControls();
      this.showToast('Ekran kilidi açıldı');
    }
  }

  private revealUnlockButton(): void {
    this.unlockBtn.classList.remove('cp-unlock-dim');
    this.clearTimer(this.unlockFadeTimer);
    this.unlockFadeTimer = window.setTimeout(() => {
      if (this.isLocked) {
        this.unlockBtn.classList.add('cp-unlock-dim');
      }
    }, 2600);
  }

  private setDrawerOpen(open: boolean): void {
    this.isDrawerOpen = open;
    this.root.classList.toggle('cp-drawer-open', open);
    this.drawerBackdropEl.hidden = !open;
    this.drawerEl.setAttribute('aria-hidden', String(!open));
    if (open) {
      this.closeMenus();
      this.clearTimer(this.controlsHideTimer);
      this.root.classList.remove('cp-controls-hidden');
      const activeItem = this.drawerListEl.querySelector('.cp-drawer-item.cp-active');
      activeItem?.scrollIntoView({ block: 'nearest' });
    } else {
      this.scheduleControlsHide();
    }
  }

  private renderEpisodeDrawer(): void {
    if (this.allEpisodes.length === 0) {
      this.drawerListEl.innerHTML = '<div class="cp-drawer-empty">Bölüm bulunamadı.</div>';
      return;
    }

    this.drawerListEl.innerHTML = this.allEpisodes
      .map((ep) => {
        const isCurrent = ep.id === this.currentEpisode?.id;
        const epNum = String(ep.episode).padStart(2, '0');
        return `
          <button type="button" class="cp-drawer-item${isCurrent ? ' cp-active' : ''}" data-ep-id="${escapeHtml(ep.id)}">
            <span class="cp-drawer-num">${epNum}</span>
            <span class="cp-drawer-info">
              <span class="cp-drawer-ep-title">${escapeHtml(ep.title)}</span>
              <span class="cp-drawer-ep-meta">${formatTime(ep.duration)} · ${escapeHtml(ep.quality)}</span>
            </span>
            ${isCurrent ? '<span class="cp-drawer-badge">Oynatılıyor</span>' : ''}
          </button>
        `;
      })
      .join('');

    this.drawerListEl.querySelectorAll<HTMLButtonElement>('.cp-drawer-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = btn.dataset.epId;
        if (epId && epId !== this.currentEpisode?.id) {
          this.setDrawerOpen(false);
          this.callbacks.onSelectEpisode(epId);
        } else {
          this.setDrawerOpen(false);
        }
      });
    });
  }

  private renderSpeedMenu(): void {
    this.speedMenuEl.innerHTML = PLAYBACK_SPEEDS.map((spd) => {
      const isActive = spd === this.playbackRate;
      const label = spd === 1 ? '1x (Normal)' : `${spd}x`;
      return `
        <button type="button" class="cp-menu-item${isActive ? ' cp-active' : ''}" role="menuitemradio" aria-checked="${isActive}" data-speed="${spd}">
          <span>${label}</span>
          ${isActive ? ICONS.check : ''}
        </button>
      `;
    }).join('');

    this.speedMenuEl.querySelectorAll<HTMLButtonElement>('.cp-menu-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const spd = Number(btn.dataset.speed);
        if (Number.isFinite(spd)) {
          this.playbackRate = spd;
          this.video.playbackRate = spd;
          this.speedBtn.textContent = `${spd}x`;
          writeStorage(STORAGE_KEYS.speed, String(spd));
          this.renderSpeedMenu();
          this.closeMenus();
          this.showToast(`Oynatma Hızı: ${spd}x`);
        }
      });
    });
  }

  private renderQualityMenu(
    levels: Array<{ index: number; height: number; bitrate: number }>
  ): void {
    if (!this.hls || levels.length <= 1) {
      const label = this.currentEpisode?.quality || 'HD';
      this.qualityBtn.textContent = label;
      this.qualityMenuEl.innerHTML = `
        <div class="cp-menu-header">Yayın Kalitesi</div>
        <button type="button" class="cp-menu-item cp-active" role="menuitemradio" aria-checked="true">
          <span>${escapeHtml(label)}</span>
          ${ICONS.check}
        </button>
      `;
      this.qualityMenuEl.querySelector('button')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeMenus();
      });
      return;
    }

    const activeLevel = this.hls.currentLevel;
    const isAuto = this.hls.autoLevelEnabled;

    // Sort highest resolution first, deduplicate heights keeping highest bitrate
    const byHeight = new Map<number, { index: number; height: number; bitrate: number }>();
    for (const lvl of levels) {
      const key = lvl.height || lvl.index;
      const existing = byHeight.get(key);
      if (!existing || lvl.bitrate > existing.bitrate) {
        byHeight.set(key, lvl);
      }
    }
    const sorted = Array.from(byHeight.values()).sort((a, b) => b.height - a.height);

    const itemsHtml = [
      `<div class="cp-menu-header">Görüntü Kalitesi</div>`,
      `<button type="button" class="cp-menu-item${isAuto ? ' cp-active' : ''}" role="menuitemradio" aria-checked="${isAuto}" data-level="-1">
        <span>Otomatik</span>
        ${isAuto ? ICONS.check : ''}
      </button>`,
      ...sorted.map((lvl) => {
        const selected = !isAuto && activeLevel === lvl.index;
        const label = lvl.height > 0 ? `${lvl.height}p${lvl.height >= 720 ? ' HD' : ''}` : `${Math.round(lvl.bitrate / 1000)} kbps`;
        return `
          <button type="button" class="cp-menu-item${selected ? ' cp-active' : ''}" role="menuitemradio" aria-checked="${selected}" data-level="${lvl.index}">
            <span>${label}</span>
            ${selected ? ICONS.check : ''}
          </button>
        `;
      }),
    ].join('');

    this.qualityMenuEl.innerHTML = itemsHtml;

    this.qualityMenuEl.querySelectorAll<HTMLButtonElement>('.cp-menu-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.hls) return;
        const levelIdx = Number(btn.dataset.level);
        this.hls.currentLevel = levelIdx;
        if (levelIdx === -1) {
          this.qualityBtn.textContent = 'Oto';
          this.showToast('Kalite: Otomatik');
        } else {
          const picked = this.hls.levels[levelIdx];
          const text = picked?.height ? `${picked.height}p` : this.currentEpisode?.quality || 'HD';
          this.qualityBtn.textContent = text;
          this.showToast(`Kalite: ${text}`);
        }
        this.renderQualityMenu(
          this.hls.levels.map((l, idx) => ({
            index: idx,
            height: l.height,
            bitrate: l.bitrate,
          }))
        );
        this.closeMenus();
      });
    });
  }

  private toggleMenu(which: 'speed' | 'quality'): void {
    if (this.openMenu === which) {
      this.closeMenus();
      return;
    }
    this.openMenu = which;
    this.speedMenuEl.hidden = which !== 'speed';
    this.qualityMenuEl.hidden = which !== 'quality';
    this.speedBtn.setAttribute('aria-expanded', String(which === 'speed'));
    this.qualityBtn.setAttribute('aria-expanded', String(which === 'quality'));
    this.clearTimer(this.controlsHideTimer);
    this.root.classList.remove('cp-controls-hidden');
  }

  private closeMenus(): void {
    this.openMenu = null;
    this.speedMenuEl.hidden = true;
    this.qualityMenuEl.hidden = true;
    this.speedBtn.setAttribute('aria-expanded', 'false');
    this.qualityBtn.setAttribute('aria-expanded', 'false');
  }

  private handleDocumentClick(e: MouseEvent): void {
    if (!this.openMenu) return;
    const target = e.target as Node;
    if (!this.speedMenuEl.contains(target) && !this.qualityMenuEl.contains(target)) {
      this.closeMenus();
    }
  }

  private handleEpisodeEnded(): void {
    if (!this.currentEpisode) return;
    this.reportProgress(true);
    this.callbacks.onEpisodeEnd(this.currentEpisode.id);
    this.showControls();

    const nextEp = this.getAdjacentEpisode(1);
    if (nextEp) {
      this.startAutoNext(nextEp);
    }
  }

  private startAutoNext(nextEp: Episode): void {
    this.cancelAutoNext();
    this.autoNextSecondsLeft = 5;
    this.autoNextTitleEl.textContent = `${nextEp.season}. Sezon ${nextEp.episode}. Bölüm — ${nextEp.title}`;
    this.autoNextCountEl.textContent = String(this.autoNextSecondsLeft);
    this.autoNextBarFillEl.style.transition = 'none';
    this.autoNextBarFillEl.style.width = '100%';
    this.autoNextEl.hidden = false;

    // Trigger smooth CSS bar shrink on next animation frame
    window.requestAnimationFrame(() => {
      if (!this.autoNextEl.hidden) {
        this.autoNextBarFillEl.style.transition = 'width 5s linear';
        this.autoNextBarFillEl.style.width = '0%';
      }
    });

    this.autoNextInterval = window.setInterval(() => {
      this.autoNextSecondsLeft -= 1;
      if (this.autoNextSecondsLeft <= 0) {
        this.cancelAutoNext();
        this.callbacks.onSelectEpisode(nextEp.id);
      } else {
        this.autoNextCountEl.textContent = String(this.autoNextSecondsLeft);
      }
    }, 1000);
  }

  private cancelAutoNext(): void {
    if (this.autoNextInterval !== null) {
      window.clearInterval(this.autoNextInterval);
      this.autoNextInterval = null;
    }
    this.autoNextEl.hidden = true;
  }

  private getAdjacentEpisode(offset: -1 | 1): Episode | null {
    if (!this.currentEpisode || this.allEpisodes.length === 0) return null;
    const idx = this.allEpisodes.findIndex((ep) => ep.id === this.currentEpisode?.id);
    if (idx === -1) return null;
    return this.allEpisodes[idx + offset] ?? null;
  }

  private goToAdjacentEpisode(offset: -1 | 1): void {
    const target = this.getAdjacentEpisode(offset);
    if (target) {
      this.callbacks.onSelectEpisode(target.id);
    }
  }

  private updatePrevNextState(): void {
    this.prevBtn.disabled = !this.getAdjacentEpisode(-1);
    this.nextBtn.disabled = !this.getAdjacentEpisode(1);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isDestroyed) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (e.key === 'Escape') {
      if (this.isDrawerOpen) {
        e.preventDefault();
        this.setDrawerOpen(false);
      } else if (this.openMenu) {
        e.preventDefault();
        this.closeMenus();
      } else if (this.isImmersiveFs) {
        e.preventDefault();
        this.setImmersiveFullscreen(false);
      }
      return;
    }

    if (this.isLocked) return;

    const key = e.key.toLowerCase();

    if (e.code === 'Space' || key === 'k') {
      e.preventDefault();
      this.togglePlayPause(true);
    } else if (e.key === 'ArrowLeft' || key === 'j') {
      e.preventDefault();
      this.seekBy(-10, true);
      this.showRipple('left', -10);
    } else if (e.key === 'ArrowRight' || key === 'l') {
      e.preventDefault();
      this.seekBy(10, true);
      this.showRipple('right', 10);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextVol = Math.min(1, (this.video.muted ? 0 : this.video.volume) + 0.1);
      this.setVolume(nextVol);
      this.showToast(`Ses: %${Math.round(nextVol * 100)}`);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextVol = Math.max(0, this.video.volume - 0.1);
      this.setVolume(nextVol);
      this.showToast(nextVol === 0 ? 'Sessiz' : `Ses: %${Math.round(nextVol * 100)}`);
    } else if (key === 'm') {
      e.preventDefault();
      this.toggleMute();
    } else if (key === 'f') {
      e.preventDefault();
      void this.toggleFullscreen();
    } else if (key === 'p') {
      e.preventDefault();
      void this.togglePiP();
    } else if (key === 'c') {
      e.preventDefault();
      this.toggleTheater();
    } else if (key === 'n') {
      const nextEp = this.getAdjacentEpisode(1);
      if (nextEp) {
        e.preventDefault();
        this.callbacks.onSelectEpisode(nextEp.id);
      }
    } else if (/^[0-9]$/.test(key)) {
      const dur = this.getEffectiveDuration();
      if (Number.isFinite(dur) && dur > 0) {
        e.preventDefault();
        const pct = Number(key) * 10;
        const targetTime = (pct / 100) * dur;
        this.video.currentTime = targetTime;
        this.updateTimeUI(targetTime, dur);
        this.showToast(`%${pct} — ${formatTime(targetTime)}`);
      }
    }
  }

  private getEffectiveDuration(): number {
    if (Number.isFinite(this.video.duration) && this.video.duration > 0) {
      return this.video.duration;
    }
    return this.currentEpisode?.duration ?? 0;
  }

  private reportProgress(force: boolean): void {
    if (!this.currentEpisode) return;
    const dur = this.getEffectiveDuration();
    if (!Number.isFinite(dur) || dur <= 0) return;
    const current = this.video.currentTime;
    if (!force && Math.abs(current - this.lastReportedTime) < 1) {
      return;
    }
    this.lastReportedTime = current;
    this.callbacks.onTimeUpdate(this.currentEpisode.id, current, dur);
  }

  private updatePlayPauseUI(): void {
    const isPlaying = !this.video.paused && !this.video.ended;
    this.playPauseBtn.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
    this.playPauseBtn.setAttribute('aria-label', isPlaying ? 'Duraklat' : 'Oynat');
    this.root.classList.toggle('cp-playing', isPlaying);
  }

  private updateVolumeUI(): void {
    const muted = this.video.muted || this.video.volume === 0;
    const vol = muted ? 0 : this.video.volume;
    this.volumeSlider.value = String(vol);
    this.volumeSlider.style.setProperty('--cp-vol-pct', `${Math.round(vol * 100)}%`);
    this.muteBtn.innerHTML = muted
      ? ICONS.volMute
      : vol < 0.5
        ? ICONS.volLow
        : ICONS.volHigh;
    this.muteBtn.setAttribute('aria-label', muted ? 'Sesi Aç' : 'Sesi Kapat');
  }

  private updateTimeUI(current: number, duration: number): void {
    const pct = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
    this.playedEl.style.width = `${pct}%`;
    this.thumbEl.style.left = `${pct}%`;
    this.timelineEl.setAttribute('aria-valuenow', String(Math.round(pct)));
    this.timeDisplayEl.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
  }

  private updateBufferedUI(): void {
    const dur = this.getEffectiveDuration();
    if (!Number.isFinite(dur) || dur <= 0 || this.video.buffered.length === 0) {
      this.bufferedEl.style.width = '0%';
      return;
    }
    try {
      const end = this.video.buffered.end(this.video.buffered.length - 1);
      const pct = Math.min(100, Math.max(0, (end / dur) * 100));
      this.bufferedEl.style.width = `${pct}%`;
    } catch {
      // Ignore IndexSizeError during source transitions
    }
  }

  private setLoading(loading: boolean): void {
    this.root.classList.toggle('cp-loading', loading);
  }

  private showControls(): void {
    if (this.isLocked) return;
    this.root.classList.remove('cp-controls-hidden');
    this.scheduleControlsHide();
  }

  private hideControls(): void {
    if (
      this.video.paused ||
      this.isHoveringControls ||
      this.openMenu ||
      this.isDrawerOpen ||
      this.isScrubbing ||
      !this.errorOverlayEl.hidden ||
      !this.autoNextEl.hidden
    ) {
      return;
    }
    this.root.classList.add('cp-controls-hidden');
  }

  private scheduleControlsHide(delayMs = 3000): void {
    this.clearTimer(this.controlsHideTimer);
    if (this.video.paused) return;
    this.controlsHideTimer = window.setTimeout(() => {
      this.hideControls();
    }, delayMs);
  }

  private showCenterFeedback(svgIcon: string): void {
    this.centerFeedbackEl.innerHTML = svgIcon;
    this.centerFeedbackEl.classList.remove('cp-animate');
    void this.centerFeedbackEl.offsetWidth;
    this.centerFeedbackEl.classList.add('cp-animate');
    this.clearTimer(this.centerFeedbackTimer);
    this.centerFeedbackTimer = window.setTimeout(() => {
      this.centerFeedbackEl.classList.remove('cp-animate');
    }, 520);
  }

  private showRipple(side: 'left' | 'right', totalSeconds: number): void {
    const el = side === 'left' ? this.rippleLeftEl : this.rippleRightEl;
    const label = side === 'left' ? `${totalSeconds} sn` : `+${Math.abs(totalSeconds)} sn`;
    el.innerHTML = `<span class="cp-ripple-badge">${side === 'left' ? ICONS.back10 : ICONS.forward10}<span>${label}</span></span>`;
    el.classList.remove('cp-ripple-active');
    void el.offsetWidth;
    el.classList.add('cp-ripple-active');

    if (side === 'left') {
      this.clearTimer(this.rippleLeftTimer);
      this.rippleLeftTimer = window.setTimeout(() => {
        el.classList.remove('cp-ripple-active');
      }, 650);
    } else {
      this.clearTimer(this.rippleRightTimer);
      this.rippleRightTimer = window.setTimeout(() => {
        el.classList.remove('cp-ripple-active');
      }, 650);
    }
  }

  private showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('cp-toast-visible');
    this.clearTimer(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('cp-toast-visible');
    }, 1800);
  }

  private showError(message: string, showRetry: boolean): void {
    this.errorMsgEl.textContent = message;
    this.errorRetryBtn.hidden = !showRetry;
    this.errorOverlayEl.hidden = false;
  }

  private hideError(): void {
    this.errorOverlayEl.hidden = true;
  }

  private clearTimer(timerId: number | null): void {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  }
}
