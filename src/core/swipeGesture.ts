export type SwipeAxisLock = 'idle' | 'horizontal' | 'vertical';

export interface SwipeDismissEvaluation {
  offsetX: number;
  containerWidth: number;
  velocityX: number; // px per ms (negative = swiping left)
}

export const DEFAULT_SWIPE_SLOP_PX = 8;
export const DEFAULT_MAX_REVEAL_PX = 360;
export const FLICK_VELOCITY_THRESHOLD_PX_PER_MS = -0.45;
export const FLICK_MIN_OFFSET_PX = -48;

export function resolveAxisLock(
  dx: number,
  dy: number,
  slopPx: number = DEFAULT_SWIPE_SLOP_PX,
): SwipeAxisLock {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX < slopPx && absY < slopPx) {
    return 'idle';
  }
  return absX >= absY ? 'horizontal' : 'vertical';
}

export function clampSwipeOffset(
  dx: number,
  maxLeftPx: number = DEFAULT_MAX_REVEAL_PX,
): number {
  if (dx >= 0) {
    return 0;
  }
  const safeMax = Math.max(0, maxLeftPx);
  return Math.max(-safeMax, dx);
}

export function computeDismissThresholdPx(containerWidth: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return 96;
  }
  return Math.min(136, Math.max(88, Math.round(containerWidth * 0.36)));
}

export function computeSwipeProgress(
  offsetX: number,
  dismissThresholdPx: number,
): number {
  if (offsetX >= 0 || dismissThresholdPx <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, Math.abs(offsetX) / dismissThresholdPx));
}

export function shouldDismissOnRelease({
  offsetX,
  containerWidth,
  velocityX,
}: SwipeDismissEvaluation): boolean {
  if (offsetX >= 0) {
    return false;
  }
  const threshold = computeDismissThresholdPx(containerWidth);
  if (Math.abs(offsetX) >= threshold) {
    return true;
  }
  return (
    offsetX <= FLICK_MIN_OFFSET_PX &&
    velocityX <= FLICK_VELOCITY_THRESHOLD_PX_PER_MS
  );
}
