import type { WatchRecord } from '../types';

const STORAGE_KEY = 'deniz-yildizi-hd:watch-progress:v1';
const WATCHED_THRESHOLD = 0.92;

export type WatchProgressMap = Record<string, WatchRecord>;

function readStorage(): WatchProgressMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as WatchProgressMap;
  } catch {
    return {};
  }
}

function writeStorage(map: WatchProgressMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota or private-mode errors gracefully
  }
}

export function loadProgressMap(): WatchProgressMap {
  return readStorage();
}

export function getWatchRecord(episodeId: string): WatchRecord | undefined {
  return readStorage()[episodeId];
}

export function updateWatchTime(
  episodeId: string,
  currentTime: number,
  duration: number
): WatchRecord {
  const map = readStorage();
  const prev = map[episodeId];
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : (prev?.duration ?? 0);
  const safeTime = Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0;
  const reachedEnd = safeDuration > 0 && safeTime / safeDuration >= WATCHED_THRESHOLD;

  const record: WatchRecord = {
    episodeId,
    currentTime: safeTime,
    duration: safeDuration,
    watched: Boolean(prev?.watched || reachedEnd),
    updatedAt: Date.now(),
  };

  map[episodeId] = record;
  writeStorage(map);
  return record;
}

export function markEpisodeEnded(episodeId: string, duration?: number): WatchRecord {
  const map = readStorage();
  const prev = map[episodeId];
  const safeDuration =
    duration && Number.isFinite(duration) && duration > 0 ? duration : (prev?.duration ?? 0);

  const record: WatchRecord = {
    episodeId,
    currentTime: safeDuration,
    duration: safeDuration,
    watched: true,
    updatedAt: Date.now(),
  };

  map[episodeId] = record;
  writeStorage(map);
  return record;
}

export function toggleWatched(episodeId: string, fallbackDuration = 0): WatchRecord {
  const map = readStorage();
  const prev = map[episodeId];
  const nextWatched = !(prev?.watched ?? false);
  const safeDuration = prev?.duration && prev.duration > 0 ? prev.duration : fallbackDuration;

  let nextTime = prev?.currentTime ?? 0;
  if (nextWatched && safeDuration > 0) {
    nextTime = safeDuration;
  } else if (!nextWatched && safeDuration > 0 && nextTime / safeDuration >= WATCHED_THRESHOLD) {
    nextTime = 0;
  }

  const record: WatchRecord = {
    episodeId,
    currentTime: nextTime,
    duration: safeDuration,
    watched: nextWatched,
    updatedAt: Date.now(),
  };

  map[episodeId] = record;
  writeStorage(map);
  return record;
}

export function getLastWatchedRecord(map?: WatchProgressMap): WatchRecord | undefined {
  const source = map ?? readStorage();
  let latest: WatchRecord | undefined;
  for (const record of Object.values(source)) {
    if (!latest || record.updatedAt > latest.updatedAt) {
      latest = record;
    }
  }
  return latest;
}

export function getProgressPercent(record?: WatchRecord, fallbackDuration = 0): number {
  if (!record) return 0;
  if (record.watched) return 100;
  const dur = record.duration > 0 ? record.duration : fallbackDuration;
  if (dur <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((record.currentTime / dur) * 100)));
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDurationLabel(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const totalMins = Math.round(seconds / 60);
  if (totalMins < 60) {
    return `${Math.max(1, totalMins)} dk`;
  }
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa`;
}
