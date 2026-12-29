import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  getMoveTargets,
  type KanbanAccessibilityMessages,
  type KanbanColumnData,
  KanbanBoard,
  type KanbanMoveEvent,
  type KanbanMoveRules,
  type KanbanRenderCardInfo,
  type KanbanRenderColumnInfo,
  useKanbanBoard,
} from 'react-native-kanban-dnd';
import { SafeAreaView } from 'react-native-safe-area-context';

import { COLUMNS, type Priority, type Task } from '@/constants/data';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const PRIORITY_COLORS: Record<Priority, string> = {
  low: '#3FA36B',
  medium: '#E0A030',
  high: '#E5484D',
};

let nextId = 100;

// One set of rules for dragging, screen reader actions, and the "Move to" picker,
// so no path can bypass them.
const rules: KanbanMoveRules<Task> = {
  canDragCard: (card) => !card.locked,
  // Only finished work can be archived.
  canDropCard: (_card, from, to) => to.id !== 'archived' || from.id === 'done',
};

const blockedReason = (to: KanbanColumnData<Task>) =>
  to.id === 'archived' ? 'Only cards in Done can be archived' : 'Not allowed';

const accessibilityMessages: Partial<KanbanAccessibilityMessages<Task, KanbanColumnData<Task>>> = {
  blocked: ({ toColumn }) => `Can't move to ${toColumn.title}. ${blockedReason(toColumn)}.`,
  locked: () => "Locked, can't be moved",
};

export default function BoardScreen() {
  const colors = Colors[useColorScheme()];
  const { columns, setColumns, onMoveCard } = useKanbanBoard<Task>(COLUMNS);
  const [movingId, setMovingId] = useState<string | null>(null);

  // Stable props, so a move only re-renders the cards in the affected columns.
  const theme = useMemo(
    () => ({
      columnBackground: colors.background,
      columnHighlightBackground: colors.highlight,
      cardBackground: colors.card,
      cardBorder: colors.border,
      text: colors.text,
      mutedText: colors.muted,
    }),
    [colors]
  );

  const renderCard = useCallback(
    ({ card, isDragging }: KanbanRenderCardInfo<Task, KanbanColumnData<Task>>) => (
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: isDragging ? colors.tint : colors.border },
        ]}>
        <View style={[styles.priority, { backgroundColor: PRIORITY_COLORS[card.priority] }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{card.title}</Text>
            {card.locked ? (
              <Text style={[styles.cardAction, { color: colors.muted }]}>Locked</Text>
            ) : (
              <Pressable hitSlop={8} onPress={() => setMovingId(card.id)}>
                <Text style={[styles.cardAction, { color: colors.tint }]}>Move</Text>
              </Pressable>
            )}
          </View>
          {card.description ? (
            <Text style={[styles.cardDescription, { color: colors.muted }]}>{card.description}</Text>
          ) : null}
          <Text style={[styles.priorityLabel, { color: PRIORITY_COLORS[card.priority] }]}>
            {card.priority.toUpperCase()}
          </Text>
        </View>
      </View>
    ),
    [colors]
  );

  const renderColumnFooter = useCallback(
    ({ column }: KanbanRenderColumnInfo<Task, KanbanColumnData<Task>>) => {
      const addCard = (title: string) => {
        const card: Task = { id: String(nextId++), title, priority: 'low' };
        setColumns((prev) =>
          prev.map((c) => (c.id === column.id ? { ...c, cards: [...c.cards, card] } : c))
        );
      };
      return <AddCardFooter colors={colors} onSubmit={addCard} />;
    },
    [colors, setColumns]
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'android' ? 'height' : 'padding'}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <KanbanBoard<Task>
          columns={columns}
          onMoveCard={onMoveCard}
          onDragStart={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
          onDragEnd={({ toColumnId }) => toColumnId && Haptics.selectionAsync()}
          {...rules}
          accessibilityMessages={accessibilityMessages}
          theme={theme}
          styles={boardStyles}
          columnWidth={290}
          renderCard={renderCard}
          renderColumnFooter={renderColumnFooter}
        />
        <MoveSheet
          columns={columns}
          cardId={movingId}
          colors={colors}
          onMove={onMoveCard}
          onClose={() => setMovingId(null)}
        />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

/** A non-drag way to move a card, using the same rules and handler as a drop. */
function MoveSheet({
  columns,
  cardId,
  colors,
  onMove,
  onClose,
}: {
  columns: KanbanColumnData<Task>[];
  cardId: string | null;
  colors: (typeof Colors)[keyof typeof Colors];
  onMove: (event: KanbanMoveEvent<Task>) => void;
  onClose: () => void;
}) {
  const info = cardId ? getMoveTargets(columns, cardId, rules) : null;

  return (
    <Modal visible={info !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetContainer}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        {info ? (
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]} accessibilityRole="header">
              Move “{info.card.title}”
            </Text>
            <Text style={[styles.sheetMuted, { color: colors.muted }]}>
              Currently in {info.fromColumn.title}
            </Text>
            {info.targets.map(({ column, allowed }) => (
              <Pressable
                key={column.id}
                disabled={!allowed}
                accessibilityRole="button"
                accessibilityState={{ disabled: !allowed }}
                accessibilityHint={allowed ? undefined : blockedReason(column)}
                onPress={() => {
                  onMove({
                    card: info.card,
                    fromColumnId: info.fromColumn.id,
                    fromIndex: info.fromIndex,
                    toColumnId: column.id,
                    toIndex: column.cards.length,
                  });
                  onClose();
                }}
                style={[styles.sheetRow, { borderColor: colors.border }]}>
                <Text style={[styles.sheetRowTitle, { color: allowed ? colors.text : colors.muted }]}>
                  {column.title}
                </Text>
                {allowed ? null : (
                  <Text style={[styles.sheetMuted, { color: colors.muted }]}>
                    {blockedReason(column)}
                  </Text>
                )}
              </Pressable>
            ))}
            <Pressable onPress={onClose} accessibilityRole="button" style={styles.sheetCancel}>
              <Text style={[styles.addText, { color: colors.tint }]}>Cancel</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function AddCardFooter({
  colors,
  onSubmit,
}: {
  colors: (typeof Colors)[keyof typeof Colors];
  onSubmit: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');

  const close = () => {
    setEditing(false);
    setTitle('');
  };

  const submit = () => {
    const trimmed = title.trim();
    if (trimmed) onSubmit(trimmed);
    close();
  };

  if (!editing) {
    return (
      <Pressable onPress={() => setEditing(true)} style={styles.addButton}>
        <Text style={[styles.addText, { color: colors.muted }]}>+ Add card</Text>
      </Pressable>
    );
  }

  return (
    <TextInput
      autoFocus
      value={title}
      onChangeText={setTitle}
      onSubmitEditing={submit}
      onBlur={close}
      placeholder="Card title"
      placeholderTextColor={colors.muted}
      returnKeyType="done"
      style={[styles.input, { color: colors.text, backgroundColor: colors.card, borderColor: colors.tint }]}
    />
  );
}

const styles = StyleSheet.create({
  columnTitle: {
    fontSize: 17,
    letterSpacing: 0.2,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  priority: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  cardAction: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  priorityLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  addButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  addText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sheetContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheet: {
    padding: 20,
    paddingBottom: 36,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    gap: 4,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  sheetMuted: {
    fontSize: 13,
  },
  sheetRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  sheetRowTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  sheetCancel: {
    paddingTop: 16,
    alignItems: 'center',
  },
  input: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
});

const boardStyles = { columnTitle: styles.columnTitle };
