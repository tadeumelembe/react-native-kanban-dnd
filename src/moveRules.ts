import type { KanbanBoardProps, KanbanCardBase, KanbanColumnData } from './types';

/** The board's `canDragCard` and `canDropCard` rules, so other move paths can share them. */
export type KanbanMoveRules<
  TCard extends KanbanCardBase,
  TColumn extends KanbanColumnData<TCard> = KanbanColumnData<TCard>,
> = Pick<KanbanBoardProps<TCard, TColumn>, 'canDragCard' | 'canDropCard'>;

export interface KanbanMoveTarget<TColumn> {
  column: TColumn;
  /** `false` when the card is locked or `canDropCard` blocks this column. */
  allowed: boolean;
}

export interface KanbanMoveTargets<TCard, TColumn> {
  card: TCard;
  fromColumn: TColumn;
  fromIndex: number;
  /** `false` when `canDragCard` locks the card. */
  canMove: boolean;
  /** Every other column, in board order. */
  targets: KanbanMoveTarget<TColumn>[];
}

/**
 * Where a card can be moved, using the same rules as dragging. Use it to build a
 * "Move to column" picker that can't bypass the board's rules.
 * Returns `null` if the card isn't on the board.
 */
export function getMoveTargets<
  TCard extends KanbanCardBase,
  TColumn extends KanbanColumnData<TCard>,
>(
  columns: TColumn[],
  cardId: string,
  rules: KanbanMoveRules<TCard, TColumn> = {}
): KanbanMoveTargets<TCard, TColumn> | null {
  for (const fromColumn of columns) {
    const fromIndex = fromColumn.cards.findIndex((c) => c.id === cardId);
    if (fromIndex === -1) continue;

    return getMoveTargetsFrom(columns, fromColumn, fromIndex, rules);
  }
  return null;
}

/** `getMoveTargets` for a card whose position is already known, without searching the board. */
export function getMoveTargetsFrom<
  TCard extends KanbanCardBase,
  TColumn extends KanbanColumnData<TCard>,
>(
  columns: TColumn[],
  fromColumn: TColumn,
  fromIndex: number,
  rules: KanbanMoveRules<TCard, TColumn>
): KanbanMoveTargets<TCard, TColumn> {
  const card = fromColumn.cards[fromIndex];
  const canMove = rules.canDragCard ? rules.canDragCard(card, fromColumn) : true;
  const targets = columns
    .filter((column) => column.id !== fromColumn.id)
    .map((column) => ({
      column,
      allowed: canMove && (!rules.canDropCard || rules.canDropCard(card, fromColumn, column)),
    }));
  return { card, fromColumn, fromIndex, canMove, targets };
}

/** Whether the board's rules allow moving the card into `toColumnId`. */
export function canMoveCard<TCard extends KanbanCardBase, TColumn extends KanbanColumnData<TCard>>(
  columns: TColumn[],
  cardId: string,
  toColumnId: string,
  rules: KanbanMoveRules<TCard, TColumn> = {}
): boolean {
  const info = getMoveTargets(columns, cardId, rules);
  if (!info?.canMove) return false;
  if (toColumnId === info.fromColumn.id) return true;
  return info.targets.some((t) => t.column.id === toColumnId && t.allowed);
}
