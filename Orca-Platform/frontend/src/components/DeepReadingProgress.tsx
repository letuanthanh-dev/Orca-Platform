'use client';

export function computeSafeReadingPercentage(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  const maxScrollable = scrollHeight - clientHeight;
  if (maxScrollable <= 0) return 100;
  const raw = Math.round((Math.max(0, scrollTop) / maxScrollable) * 100);
  return Math.min(100, Math.max(0, raw));
}

export function extractYouTubeId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const match = String(rawUrl)
    .trim()
    .match(
      /(?:youtube\.com\/watch\?(?:[^#\s]*&)?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/
    );
  return match ? match[1] : null;
}
