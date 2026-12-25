import './styles/theme.css';
import './styles/player.css';

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  Search,
  createIcons,
} from 'lucide';

import { CinemaPlayer } from './player/CinemaPlayer';
import {
  formatDurationLabel,
  formatTime,
  getLastWatchedRecord,
  getProgressPercent,
  loadProgressMap,
  markEpisodeEnded,
  toggleWatched,
  updateWatchTime,
  type WatchProgressMap,
} from './state/watchProgress';
import type { Episode } from './types';

type FilterMode = 'all' | 'unwatched' | 'watched';

const LUCIDE_ICONS = {
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  Search,
};

interface PortalState {
  episodes: Episode[];
  progressMap: WatchProgressMap;
  activeEpisodeId: string | null;
  filter: FilterMode;
  searchQuery: string;
  isTheater: boolean;
}

const state: PortalState = {
  episodes: [],
  progressMap: loadProgressMap(),
  activeEpisodeId: null,
  filter: 'all',
  searchQuery: '',
  isTheater: false,
};

let player: CinemaPlayer | null = null;
let lastPersistedTime = -1;
let lastPersistedEpisodeId: string | null = null;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function refreshIcons(): void {
  createIcons({
    icons: LUCIDE_ICONS,
    attrs: { 'stroke-width': '1.75' },
    nameAttr: 'data-lucide',
  });
}

function getEpisodeById(id: string | null): Episode | undefined {
  if (!id) return undefined;
  return state.episodes.find((ep) => ep.id === id);
}

function getHeroEpisode(): Episode | undefined {
  const lastRecord = getLastWatchedRecord(state.progressMap);
  if (lastRecord) {
    const matched = getEpisodeById(lastRecord.episodeId);
    if (matched) return matched;
  }
  return state.episodes[0];
}

function getStartTimeForEpisode(episode: Episode): number {
  const rec = state.progressMap[episode.id];
  if (!rec || rec.watched) return 0;
  const dur = rec.duration > 0 ? rec.duration : episode.duration;
  if (dur > 0 && rec.currentTime / dur >= 0.92) return 0;
  return rec.currentTime > 3 ? rec.currentTime : 0;
}

function getFilteredEpisodes(): Episode[] {
  const q = state.searchQuery.trim().toLocaleLowerCase('tr-TR');
  return state.episodes.filter((ep) => {
    const rec = state.progressMap[ep.id];
    const isWatched = Boolean(rec?.watched);
    if (state.filter === 'watched' && !isWatched) return false;
    if (state.filter === 'unwatched' && isWatched) return false;
    if (!q) return true;
    const haystack = `${ep.episode}. bölüm ${ep.title} ${ep.subtitle ?? ''}`.toLocaleLowerCase('tr-TR');
    return haystack.includes(q);
  });
}

function renderShell(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;

  app.innerHTML = `
    <div class="portal-shell">
      <header class="portal-header">
        <div class="brand-group">
          <h1 class="brand-title">Deniz Yıldızı</h1>
          <span class="brand-kicker">Özel Gösterim · Ayça</span>
        </div>
        <div class="header-stat" id="header-watched-stat">
          <span>0 / 0 İzlendi</span>
        </div>
      </header>

      <section class="hero-slot" id="hero-slot" aria-label="Kaldığın Yerden Devam Et"></section>

      <section class="player-section" id="player-section" aria-label="Video Oynatıcı">
        <div class="player-stage-frame">
          <div class="player-mount" id="player-mount"></div>
        </div>

        <div class="player-placeholder-notice" id="player-placeholder-notice" role="status">
          <span id="player-placeholder-text">Bu bölüm henüz yüklenmedi. Şimdilik 1. Bölüm demo akışını test edebilirsin.</span>
          <button type="button" class="btn-ghost" id="btn-jump-demo">
            <i data-lucide="play"></i>
            <span>1. Bölüme Dön</span>
          </button>
        </div>

        <div class="player-meta-bar" id="player-meta-bar"></div>
      </section>

      <section class="episodes-section" aria-label="1. Sezon Bölümleri">
        <div class="section-toolbar">
          <div class="section-heading-group">
            <h2 class="section-title">1. Sezon</h2>
            <p class="section-caption" id="episodes-count-caption">0 / 0 bölüm</p>
          </div>

          <div class="toolbar-controls">
            <div class="filter-tabs" role="tablist" aria-label="Bölüm filtresi">
              <button type="button" class="filter-tab is-active" data-filter="all" role="tab" aria-selected="true">Tümü</button>
              <button type="button" class="filter-tab" data-filter="unwatched" role="tab" aria-selected="false">İzlenmedi</button>
              <button type="button" class="filter-tab" data-filter="watched" role="tab" aria-selected="false">İzlendi</button>
            </div>

            <label class="search-box">
              <i data-lucide="search"></i>
              <input
                type="search"
                id="episode-search-input"
                class="search-input"
                placeholder="Bölüm ara..."
                autocomplete="off"
              />
            </label>
          </div>
        </div>

        <div class="episodes-list" id="episodes-grid"></div>
      </section>

      <footer class="portal-footer">
        <span>Deniz Yıldızı · Özel Arşiv</span>
        <span>İzleme ilerlemesi bu cihazda saklanır</span>
      </footer>
    </div>
  `;

  refreshIcons();

  const filterTabs = app.querySelectorAll<HTMLButtonElement>('.filter-tab');
  filterTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFilter = btn.dataset.filter as FilterMode | undefined;
      if (!nextFilter || nextFilter === state.filter) return;
      state.filter = nextFilter;
      filterTabs.forEach((t) => {
        const active = t.dataset.filter === state.filter;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderEpisodesGrid();
    });
  });

  const searchInput = app.querySelector<HTMLInputElement>('#episode-search-input');
  searchInput?.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    renderEpisodesGrid();
  });

  const jumpDemoBtn = app.querySelector<HTMLButtonElement>('#btn-jump-demo');
  jumpDemoBtn?.addEventListener('click', () => {
    const firstPlayable = state.episodes.find((e) => Boolean(e.streamUrl)) ?? state.episodes[0];
    if (firstPlayable) {
      selectEpisode(firstPlayable.id, true);
    }
  });
}

function renderHeaderStats(): void {
  const el = document.querySelector<HTMLElement>('#header-watched-stat span');
  if (!el) return;
  const total = state.episodes.length;
  const watchedCount = state.episodes.filter((ep) => state.progressMap[ep.id]?.watched).length;
  el.textContent = `${watchedCount} / ${total} İzlendi`;
}

function renderHero(): void {
  const slot = document.querySelector<HTMLElement>('#hero-slot');
  if (!slot) return;

  const heroEp = getHeroEpisode();
  if (!heroEp) {
    slot.innerHTML = '';
    return;
  }

  const record = state.progressMap[heroEp.id];
  const percent = getProgressPercent(record, heroEp.duration);
  const hasProgress = Boolean(record && (record.currentTime > 3 || record.watched));
  const dur = record?.duration && record.duration > 0 ? record.duration : heroEp.duration;
  const remaining = Math.max(0, dur - (record?.currentTime ?? 0));

  const eyebrowText = hasProgress ? 'Kaldığın Yerden Devam Et' : 'Gösterime Hazır';
  const ctaLabel = record?.watched
    ? 'Baştan İzle'
    : hasProgress
      ? `Devam Et (${formatTime(record!.currentTime)})`
      : 'İzlemeye Başla';

  const progressSummary = record?.watched
    ? 'Tamamlandı · %100'
    : hasProgress
      ? `${formatTime(record!.currentTime)} / ${formatTime(dur)} · ${formatDurationLabel(remaining)} kaldı`
      : `${formatDurationLabel(dur)} · ${heroEp.quality}`;

  slot.innerHTML = `
    <article class="hero-band">
      <div class="hero-content">
        <span class="hero-eyebrow">${escapeHtml(eyebrowText)}</span>
        <h2 class="hero-title">${escapeHtml(heroEp.title)}</h2>
        ${heroEp.subtitle ? `<p class="hero-subtitle">${escapeHtml(heroEp.subtitle)}</p>` : ''}

        <div class="hero-progress-wrap">
          <div class="hero-progress-meta">
            <span>Sezon ${pad2(heroEp.season)} · Bölüm ${pad2(heroEp.episode)}</span>
            <span id="hero-progress-label">${escapeHtml(progressSummary)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="hero-progress-fill" style="width: ${percent}%"></div>
          </div>
        </div>

        <div class="hero-actions">
          <button type="button" class="btn-primary" id="hero-resume-btn">
            <i data-lucide="play"></i>
            <span>${escapeHtml(ctaLabel)}</span>
          </button>
          ${
            hasProgress && !record?.watched
              ? `<button type="button" class="btn-ghost" id="hero-restart-btn">
                   <i data-lucide="rotate-ccw"></i>
                   <span>Baştan Başlat</span>
                 </button>`
              : ''
          }
        </div>
      </div>

      <div class="hero-still-wrap">
        <img src="${escapeHtml(heroEp.posterUrl)}" alt="${escapeHtml(heroEp.title)}" />
        ${
          percent > 0
            ? `<div class="hero-still-progress"><div class="hero-still-progress-fill" id="hero-still-progress-fill" style="width: ${percent}%"></div></div>`
            : ''
        }
      </div>
    </article>
  `;

  refreshIcons();

  slot.querySelector<HTMLButtonElement>('#hero-resume-btn')?.addEventListener('click', () => {
    selectEpisode(heroEp.id, true, record?.watched ? 0 : undefined);
  });

  slot.querySelector<HTMLButtonElement>('#hero-restart-btn')?.addEventListener('click', () => {
    selectEpisode(heroEp.id, true, 0);
  });
}

function renderPlayerMeta(): void {
  const bar = document.querySelector<HTMLElement>('#player-meta-bar');
  const notice = document.querySelector<HTMLElement>('#player-placeholder-notice');
  const noticeText = document.querySelector<HTMLElement>('#player-placeholder-text');
  if (!bar) return;

  const ep = getEpisodeById(state.activeEpisodeId);
  if (!ep) {
    bar.innerHTML = '';
    notice?.classList.remove('is-visible');
    return;
  }

  const idx = state.episodes.findIndex((e) => e.id === ep.id);
  const prevEp = idx > 0 ? state.episodes[idx - 1] : undefined;
  const nextEp = idx >= 0 && idx < state.episodes.length - 1 ? state.episodes[idx + 1] : undefined;
  const isWatched = Boolean(state.progressMap[ep.id]?.watched);

  if (notice && noticeText) {
    if (!ep.streamUrl) {
      noticeText.textContent = `${ep.title} için R2 medya akışı henüz eklenmedi. Oynatıcıyı test etmek için 1. Bölüm demo akışına dönebilirsin.`;
      notice.classList.add('is-visible');
    } else {
      notice.classList.remove('is-visible');
    }
  }

  bar.innerHTML = `
    <div class="player-meta-info">
      <div class="player-meta-kicker">
        Sezon ${pad2(ep.season)} · Bölüm ${pad2(ep.episode)} · ${escapeHtml(ep.quality)} · ${escapeHtml(formatDurationLabel(ep.duration))}
      </div>
      <h3 class="player-meta-title">${escapeHtml(ep.title)}</h3>
      ${ep.subtitle ? `<p class="player-meta-sub">${escapeHtml(ep.subtitle)}</p>` : ''}
    </div>

    <div class="player-meta-actions">
      <button type="button" class="watched-toggle-btn ${isWatched ? 'is-watched' : ''}" id="active-watched-toggle">
        <i data-lucide="check"></i>
        <span>${isWatched ? 'İzlendi' : 'İzlendi İşaretle'}</span>
      </button>
      ${
        prevEp
          ? `<button type="button" class="btn-ghost" id="meta-prev-btn">
               <i data-lucide="chevron-left"></i>
               <span>Önceki</span>
             </button>`
          : ''
      }
      ${
        nextEp
          ? `<button type="button" class="btn-ghost" id="meta-next-btn">
               <span>Sonraki</span>
               <i data-lucide="chevron-right"></i>
             </button>`
          : ''
      }
    </div>
  `;

  refreshIcons();

  bar.querySelector<HTMLButtonElement>('#active-watched-toggle')?.addEventListener('click', () => {
    handleToggleWatched(ep);
  });
  bar.querySelector<HTMLButtonElement>('#meta-prev-btn')?.addEventListener('click', () => {
    if (prevEp) selectEpisode(prevEp.id, false);
  });
  bar.querySelector<HTMLButtonElement>('#meta-next-btn')?.addEventListener('click', () => {
    if (nextEp) selectEpisode(nextEp.id, false);
  });
}

function renderEpisodesGrid(): void {
  const grid = document.querySelector<HTMLElement>('#episodes-grid');
  const caption = document.querySelector<HTMLElement>('#episodes-count-caption');
  if (!grid) return;

  const filtered = getFilteredEpisodes();
  if (caption) {
    caption.textContent = `${filtered.length} / ${state.episodes.length} bölüm`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        Aradığın kritere uygun bölüm bulunamadı. Filtreyi veya arama metnini temizlemeyi dene.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((ep) => {
      const rec = state.progressMap[ep.id];
      const percent = getProgressPercent(rec, ep.duration);
      const isWatched = Boolean(rec?.watched);
      const isPlaying = ep.id === state.activeEpisodeId;
      const isUpcoming = !ep.streamUrl;

      let statusText = isUpcoming ? 'Hazırlanıyor' : `${formatDurationLabel(ep.duration)} · ${ep.quality}`;
      if (isWatched) {
        statusText = `${formatDurationLabel(ep.duration)} · İzlendi`;
      } else if (rec && rec.currentTime > 3) {
        statusText = `${formatTime(rec.currentTime)} · %${percent}`;
      }

      return `
        <article
          class="episode-row ${isPlaying ? 'is-playing' : ''} ${isWatched ? 'is-watched' : ''} ${isUpcoming ? 'is-upcoming' : ''}"
          data-episode-id="${escapeHtml(ep.id)}"
        >
          <button
            type="button"
            class="episode-still-btn"
            data-action="play"
            data-episode-id="${escapeHtml(ep.id)}"
            aria-label="${escapeHtml(ep.title)} izle"
          >
            <img
              class="episode-still-img"
              src="${escapeHtml(ep.posterUrl)}"
              alt="${escapeHtml(ep.title)}"
              loading="lazy"
            />
            <span class="episode-still-hover" aria-hidden="true">
              <i data-lucide="play"></i>
            </span>
            <div class="card-progress-bar" ${percent === 0 ? 'style="opacity: 0"' : ''}>
              <div class="card-progress-fill" style="width: ${percent}%"></div>
            </div>
          </button>

          <div class="episode-row-main">
            <div class="episode-row-heading">
              <span class="episode-index">${pad2(ep.episode)}</span>
              <button
                type="button"
                class="episode-title-btn"
                data-action="play"
                data-episode-id="${escapeHtml(ep.id)}"
              >
                ${escapeHtml(ep.title)}
              </button>
            </div>
            ${ep.subtitle ? `<p class="episode-subtitle">${escapeHtml(ep.subtitle)}</p>` : ''}
            <div class="episode-meta-line">
              ${isPlaying ? `<span class="episode-playing-label">Oynatılıyor</span><span>·</span>` : ''}
              <span data-role="progress-text">${escapeHtml(statusText)}</span>
            </div>
          </div>

          <div class="episode-row-actions">
            <button
              type="button"
              class="row-watched-btn ${isWatched ? 'is-watched' : ''}"
              data-action="toggle-watched"
              data-episode-id="${escapeHtml(ep.id)}"
              aria-pressed="${isWatched}"
              aria-label="${escapeHtml(ep.title)} izlendi olarak işaretle"
              title="${isWatched ? 'İzlendi işaretini kaldır' : 'İzlendi olarak işaretle'}"
            >
              <i data-lucide="check"></i>
              <span>${isWatched ? 'İzlendi' : 'İşaretle'}</span>
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  refreshIcons();

  grid.querySelectorAll<HTMLButtonElement>('[data-action="play"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.episodeId;
      if (id) selectEpisode(id, true);
    });
  });

  grid.querySelectorAll<HTMLButtonElement>('[data-action="toggle-watched"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.episodeId;
      const ep = getEpisodeById(id ?? null);
      if (ep) handleToggleWatched(ep);
    });
  });
}

function updateProgressInPlace(episodeId: string): void {
  const ep = getEpisodeById(episodeId);
  if (!ep) return;
  const rec = state.progressMap[episodeId];
  const percent = getProgressPercent(rec, ep.duration);

  const row = document.querySelector<HTMLElement>(`[data-episode-id="${CSS.escape(episodeId)}"]`);
  if (row) {
    const bar = row.querySelector<HTMLElement>('.card-progress-bar');
    if (bar) bar.style.opacity = percent > 0 ? '1' : '0';
    const fill = row.querySelector<HTMLElement>('.card-progress-fill');
    if (fill) fill.style.width = `${percent}%`;
    const text = row.querySelector<HTMLElement>('[data-role="progress-text"]');
    if (text && rec) {
      text.textContent = rec.watched
        ? `${formatDurationLabel(ep.duration)} · İzlendi`
        : `${formatTime(rec.currentTime)} · %${percent}`;
    }
  }

  const heroEp = getHeroEpisode();
  if (heroEp && heroEp.id === episodeId) {
    const heroFill = document.querySelector<HTMLElement>('#hero-progress-fill');
    const heroStillFill = document.querySelector<HTMLElement>('#hero-still-progress-fill');
    const heroLabel = document.querySelector<HTMLElement>('#hero-progress-label');
    if (heroFill) heroFill.style.width = `${percent}%`;
    if (heroStillFill) heroStillFill.style.width = `${percent}%`;
    if (heroLabel && rec) {
      const dur = rec.duration > 0 ? rec.duration : ep.duration;
      const remaining = Math.max(0, dur - rec.currentTime);
      heroLabel.textContent = rec.watched
        ? 'Tamamlandı · %100'
        : `${formatTime(rec.currentTime)} / ${formatTime(dur)} · ${formatDurationLabel(remaining)} kaldı`;
    }
  }
}

function handleToggleWatched(episode: Episode): void {
  const updated = toggleWatched(episode.id, episode.duration);
  state.progressMap[episode.id] = updated;
  renderHeaderStats();
  renderHero();
  renderPlayerMeta();
  renderEpisodesGrid();
}

function selectEpisode(episodeId: string, scrollToPlayer: boolean, overrideStartTime?: number): void {
  const ep = getEpisodeById(episodeId);
  if (!ep) return;

  state.activeEpisodeId = ep.id;
  const startTime = overrideStartTime !== undefined ? overrideStartTime : getStartTimeForEpisode(ep);

  renderPlayerMeta();
  renderEpisodesGrid();

  if (player) {
    player.loadEpisode(ep, startTime, state.episodes);
  }

  if (scrollToPlayer) {
    const section = document.querySelector<HTMLElement>('#player-section');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function initPlayer(): void {
  const mount = document.querySelector<HTMLElement>('#player-mount');
  if (!mount) return;

  player = new CinemaPlayer(mount, {
    onTimeUpdate(episodeId, currentTime, duration) {
      const prevWatched = Boolean(state.progressMap[episodeId]?.watched);
      const shouldPersist =
        lastPersistedEpisodeId !== episodeId ||
        Math.abs(currentTime - lastPersistedTime) >= 1.5 ||
        (duration > 0 && currentTime / duration >= 0.92 && !prevWatched);

      if (!shouldPersist) return;

      lastPersistedEpisodeId = episodeId;
      lastPersistedTime = currentTime;

      const updated = updateWatchTime(episodeId, currentTime, duration);
      state.progressMap[episodeId] = updated;

      if (!prevWatched && updated.watched) {
        renderHeaderStats();
        renderHero();
        renderPlayerMeta();
        renderEpisodesGrid();
      } else {
        updateProgressInPlace(episodeId);
      }
    },
    onEpisodeEnd(episodeId) {
      const ep = getEpisodeById(episodeId);
      const updated = markEpisodeEnded(episodeId, ep?.duration);
      state.progressMap[episodeId] = updated;
      renderHeaderStats();
      renderHero();
      renderPlayerMeta();
      renderEpisodesGrid();
    },
    onSelectEpisode(episodeId) {
      selectEpisode(episodeId, false);
    },
    onToggleTheater(isTheater) {
      state.isTheater = isTheater;
      document.body.classList.toggle('theater-active', isTheater);
      document.querySelector('#player-section')?.classList.toggle('is-theater', isTheater);
    },
  });
}

async function bootstrap(): Promise<void> {
  renderShell();

  try {
    const response = await fetch('./episodes.json', { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`episodes.json yüklenemedi (${response.status})`);
    }
    const data = (await response.json()) as Episode[];
    state.episodes = Array.isArray(data) ? data : [];
  } catch (err) {
    const grid = document.querySelector<HTMLElement>('#episodes-grid');
    if (grid) {
      grid.innerHTML = `<div class="empty-state">Bölüm listesi yüklenirken bir sorun oluştu: ${escapeHtml(String(err))}</div>`;
    }
    return;
  }

  initPlayer();
  renderHeaderStats();
  renderHero();

  const initialEp = getHeroEpisode() ?? state.episodes[0];
  if (initialEp) {
    selectEpisode(initialEp.id, false);
  } else {
    renderEpisodesGrid();
  }
}

void bootstrap();
