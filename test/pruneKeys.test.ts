import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pruneKeys } from '../src/pruneKeys.ts';

test('removes entries that are no longer on the board', () => {
  assert.deepEqual(pruneKeys({ todo: 1, removed: 2, done: 3 }, ['todo', 'done']), {
    todo: 1,
    done: 3,
  });
});

test('does not add entries for keys that have not been measured yet', () => {
  assert.deepEqual(pruneKeys({ todo: 1 }, ['todo', 'new']), { todo: 1 });
});
