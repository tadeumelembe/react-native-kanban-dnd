import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getAutoScrollStep } from '../src/autoScroll.ts';

const step = (position: number, elapsed: number | null = 1000 / 60) =>
  getAutoScrollStep({ position, size: 400, threshold: 60, speed: 12, elapsed });

const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not close to ${expected}`);

test('does not scroll away from the edges', () => {
  assert.equal(step(60), 0);
  assert.equal(step(200), 0);
  assert.equal(step(340), 0);
});

test('speeds up towards each edge and caps past it', () => {
  close(step(30), -6);
  close(step(0), -12);
  close(step(-50), -12);
  close(step(370), 6);
  close(step(400), 12);
  close(step(450), 12);
});

test('covers the same distance per second at 60 Hz and 120 Hz', () => {
  close(step(400, 1000 / 120) * 120, step(400, 1000 / 60) * 60);
});

test('treats the first frame as a 60 Hz frame', () => {
  close(step(400, null), 12);
});

test('limits the jump after a long frame', () => {
  close(step(400, 1000), 36);
});
