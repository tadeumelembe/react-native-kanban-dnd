import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canMoveCard, getMoveTargets } from '../src/moveRules.ts';

type Card = { id: string; locked?: boolean };
type Column = { id: string; title: string; cards: Card[] };

const columns: Column[] = [
  { id: 'todo', title: 'To Do', cards: [{ id: '1' }, { id: '2', locked: true }] },
  { id: 'done', title: 'Done', cards: [{ id: '3' }] },
  { id: 'archived', title: 'Archived', cards: [] },
];

const rules = {
  canDragCard: (card: Card) => !card.locked,
  canDropCard: (_card: Card, from: Column, to: Column) =>
    to.id !== 'archived' || from.id === 'done',
};

const allowed = (cardId: string) =>
  getMoveTargets(columns, cardId, rules)
    ?.targets.map((t) => `${t.column.id}:${t.allowed}`)
    .join(' ');

test('lists every other column with its rule result', () => {
  assert.equal(allowed('1'), 'done:true archived:false');
  assert.equal(allowed('3'), 'todo:true archived:true');
});

test('reports the source position', () => {
  const info = getMoveTargets(columns, '3', rules);
  assert.equal(info?.fromColumn.id, 'done');
  assert.equal(info?.fromIndex, 0);
  assert.equal(info?.canMove, true);
});

test('locked cards have no allowed targets', () => {
  assert.equal(getMoveTargets(columns, '2', rules)?.canMove, false);
  assert.equal(allowed('2'), 'done:false archived:false');
});

test('allows everything without rules', () => {
  assert.equal(
    getMoveTargets(columns, '2')
      ?.targets.map((t) => t.allowed)
      .join(),
    'true,true'
  );
});

test('returns null for unknown cards', () => {
  assert.equal(getMoveTargets(columns, 'missing', rules), null);
  assert.equal(canMoveCard(columns, 'missing', 'done', rules), false);
});

test('canMoveCard applies the same rules', () => {
  assert.equal(canMoveCard(columns, '1', 'done', rules), true);
  assert.equal(canMoveCard(columns, '1', 'archived', rules), false);
  assert.equal(canMoveCard(columns, '1', 'todo', rules), true);
  assert.equal(canMoveCard(columns, '2', 'todo', rules), false);
  assert.equal(canMoveCard(columns, '3', 'archived', rules), true);
  assert.equal(canMoveCard(columns, '1', 'nowhere', rules), false);
});
