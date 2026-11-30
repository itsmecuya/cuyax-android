import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSwipeOffset,
  computeDismissThresholdPx,
  computeSwipeProgress,
  resolveAxisLock,
  shouldDismissOnRelease,
} from './swipeGesture';

test('resolveAxisLock waits for slop then distinguishes horizontal vs vertical intent', () => {
  assert.equal(resolveAxisLock(4, 3), 'idle');
  assert.equal(resolveAxisLock(-12, 5), 'horizontal');
  assert.equal(resolveAxisLock(3, 14), 'vertical');
});

test('clampSwipeOffset restricts gesture to left-swipe only within maxLeftPx', () => {
  assert.equal(clampSwipeOffset(24, 300), 0);
  assert.equal(clampSwipeOffset(0, 300), 0);
  assert.equal(clampSwipeOffset(-85, 300), -85);
  assert.equal(clampSwipeOffset(-420, 300), -300);
});

test('computeDismissThresholdPx bounds threshold for mobile and wide desktop rows', () => {
  assert.equal(computeDismissThresholdPx(320), 115);
  assert.equal(computeDismissThresholdPx(200), 88);
  assert.equal(computeDismissThresholdPx(820), 136);
});

test('computeSwipeProgress maps left offset into 0..1 range', () => {
  assert.equal(computeSwipeProgress(0, 100), 0);
  assert.equal(computeSwipeProgress(15, 100), 0);
  assert.equal(computeSwipeProgress(-50, 100), 0.5);
  assert.equal(computeSwipeProgress(-160, 100), 1);
});

test('shouldDismissOnRelease triggers on distance threshold or brisk left flick', () => {
  // Too short & slow -> snap back
  assert.equal(
    shouldDismissOnRelease({ offsetX: -40, containerWidth: 360, velocityX: -0.2 }),
    false,
  );
  // Short distance even if fast -> ignore accidental micro-flick
  assert.equal(
    shouldDismissOnRelease({ offsetX: -24, containerWidth: 360, velocityX: -0.9 }),
    false,
  );
  // Past distance threshold (~130px on 360px row)
  assert.equal(
    shouldDismissOnRelease({ offsetX: -135, containerWidth: 360, velocityX: -0.05 }),
    true,
  );
  // Brisk left flick past minimum flick distance (-48px)
  assert.equal(
    shouldDismissOnRelease({ offsetX: -62, containerWidth: 360, velocityX: -0.65 }),
    true,
  );
});
