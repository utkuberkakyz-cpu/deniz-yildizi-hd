export interface ThumbnailCue {
  start: number;
  end: number;
  url: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

/**
 * Parse a WebVTT timestamp such as "00:01:23.450" or "01:23.450" into seconds.
 */
export function parseVttTime(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) {
    return NaN;
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return NaN;
}

/**
 * Parse WebVTT thumbnail sprite cues (supports optional #xywh=x,y,w,h fragments).
 */
export function parseVttThumbnails(vttText: string, vttUrl: string): ThumbnailCue[] {
  const cues: ThumbnailCue[] = [];
  const normalized = vttText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);

  let baseHref: string;
  try {
    baseHref = new URL(vttUrl, window.location.href).href;
  } catch {
    baseHref = window.location.href;
  }

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) continue;
    if (
      lines[0].startsWith('WEBVTT') ||
      lines[0].startsWith('NOTE') ||
      lines[0].startsWith('STYLE') ||
      lines[0].startsWith('REGION')
    ) {
      continue;
    }

    const timingIdx = lines.findIndex((line) => line.includes('-->'));
    if (timingIdx === -1 || timingIdx + 1 >= lines.length) continue;

    const timingLine = lines[timingIdx];
    const [startRaw, endAndSettings] = timingLine.split('-->');
    if (!startRaw || !endAndSettings) continue;

    const endRaw = endAndSettings.trim().split(/\s+/)[0];
    const start = parseVttTime(startRaw);
    const end = parseVttTime(endRaw);
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) continue;

    const payload = lines[timingIdx + 1];
    if (!payload) continue;

    const [rawImgPath, hashFragment] = payload.split('#');
    if (!rawImgPath) continue;

    let resolvedUrl: string;
    try {
      resolvedUrl = new URL(rawImgPath.trim(), baseHref).href;
    } catch {
      resolvedUrl = rawImgPath.trim();
    }

    const cue: ThumbnailCue = {
      start,
      end,
      url: resolvedUrl,
    };

    if (hashFragment) {
      const xywhMatch = hashFragment.match(/xywh=(\d+),(\d+),(\d+),(\d+)/i);
      if (xywhMatch) {
        cue.x = Number(xywhMatch[1]);
        cue.y = Number(xywhMatch[2]);
        cue.w = Number(xywhMatch[3]);
        cue.h = Number(xywhMatch[4]);
      }
    }

    cues.push(cue);
  }

  cues.sort((a, b) => a.start - b.start);
  return cues;
}

/**
 * Fetch and parse a WebVTT thumbnail file. Returns an empty array on any error
 * so the player gracefully degrades to a timestamp-only tooltip.
 */
export async function loadVttThumbnails(
  vttUrl: string,
  signal?: AbortSignal
): Promise<ThumbnailCue[]> {
  if (!vttUrl) return [];
  try {
    const response = await fetch(vttUrl, { signal });
    if (!response.ok) return [];
    const text = await response.text();
    return parseVttThumbnails(text, vttUrl);
  } catch {
    return [];
  }
}

/**
 * Binary search for the thumbnail cue covering the given time in seconds.
 */
export function findThumbnailCue(cues: ThumbnailCue[], time: number): ThumbnailCue | null {
  if (cues.length === 0 || Number.isNaN(time) || time < 0) return null;

  let lo = 0;
  let hi = cues.length - 1;

  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const cue = cues[mid];
    if (time < cue.start) {
      hi = mid - 1;
    } else if (time >= cue.end) {
      lo = mid + 1;
    } else {
      return cue;
    }
  }

  // Handle exact end of last cue
  const last = cues[cues.length - 1];
  if (time >= last.start && time <= last.end + 0.5) {
    return last;
  }

  return null;
}
