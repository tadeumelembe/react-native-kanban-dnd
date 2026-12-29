const BASE_FRAME = 1000 / 60;
/** Longest frame (ms) to make up for, so a stutter doesn't make the list jump. */
const MAX_ELAPSED = 50;

export interface AutoScrollInput {
  /** Finger position within the viewport, along the scroll axis. */
  position: number;
  /** Viewport length along the scroll axis. */
  size: number;
  threshold: number;
  /** Maximum speed, in points per 1/60 s. */
  speed: number;
  /** Time since the previous frame (ms), or `null` on the first one. */
  elapsed: number | null;
}

/**
 * How far to scroll this frame: 0 away from the edges, up to `speed` at an edge.
 * Scaled by elapsed time, so it's equally fast on 60 Hz and 120 Hz screens.
 */
export function getAutoScrollStep(input: AutoScrollInput) {
  'worklet';
  const { position, size, threshold, speed, elapsed } = input;
  const distance = speed * (Math.min(elapsed ?? BASE_FRAME, MAX_ELAPSED) / BASE_FRAME);
  if (position < threshold) return -distance * (1 - Math.max(position, 0) / threshold);
  if (position > size - threshold) {
    return distance * (1 - Math.max(size - position, 0) / threshold);
  }
  return 0;
}
