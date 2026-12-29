import { AccessibilityInfo, Platform } from 'react-native';

import type { KanbanAccessibilityMessages, KanbanCardBase, KanbanColumnData } from './types';

export const defaultAccessibilityMessages: KanbanAccessibilityMessages<
  KanbanCardBase,
  KanbanColumnData<KanbanCardBase>
> = {
  moveToColumn: ({ column, allowed }) =>
    allowed ? `Move to ${column.title}` : `Move to ${column.title}, not allowed`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  moved: ({ column, index, count }) =>
    `Moved to ${column.title}, position ${index + 1} of ${count}`,
  blocked: ({ toColumn }) => `Can't move to ${toColumn.title}`,
  locked: () => "Can't be moved",
};

export function announce(message: string) {
  if (!message) return;
  // On iOS, queue behind the focused element's label instead of being cut off by it.
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
  } else {
    AccessibilityInfo.announceForAccessibility(message);
  }
}
