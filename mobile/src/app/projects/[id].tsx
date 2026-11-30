import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";

import { dueState, formatDue, groupByStatus } from "@/board/logic";
import { STATUSES, STATUS_LABELS, type Task, type TaskStatus } from "@/board/types";
import { useBoard } from "@/hooks/use-board";
import { useSyncStatus } from "@/hooks/use-sync";
import { useApp, withApi } from "@/state/app";
import { Banner, Button, OfflineBanner, Text } from "@/ui/components";
import { useTheme } from "@/ui/theme";

function TaskCard({
  task,
  index,
  count,
  onStep,
  onMove,
  onEdit,
  onDelete,
  waiting,
}: {
  task: Task;
  waiting: boolean;
  index: number;
  count: number;
  onStep(direction: -1 | 1): void;
  onMove(): void;
  onEdit(): void;
  onDelete(): void;
}) {
  const theme = useTheme();
  const due = task.due_date ? dueState(task.due_date, task.status) : "none";
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit task ${task.title}`}
        onPress={onEdit}
      >
        <Text style={styles.cardTitle}>{task.title}</Text>
        {waiting ? <Text style={{ color: theme.primary }}>Waiting to sync</Text> : null}
        <Text style={{ color: theme.subtext }}>
          {task.priority[0]!.toUpperCase() + task.priority.slice(1)} priority
          {task.due_date
            ? ` · Due ${formatDue(task.due_date)}${due === "overdue" ? " (overdue)" : due === "today" ? " (today)" : ""}`
            : ""}
        </Text>
      </Pressable>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Move ${task.title} up`}
          disabled={index === 0}
          onPress={() => onStep(-1)}
          style={[styles.chip, { borderColor: theme.border }, index === 0 && styles.off]}
        >
          <Text>Up</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Move ${task.title} down`}
          disabled={index === count - 1}
          onPress={() => onStep(1)}
          style={[styles.chip, { borderColor: theme.border }, index === count - 1 && styles.off]}
        >
          <Text>Down</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Move ${task.title} to another column`}
          onPress={onMove}
          style={[styles.chip, { borderColor: theme.border }]}
        >
          <Text>Move to…</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${task.title}`}
          onPress={onDelete}
          style={[styles.chip, { borderColor: theme.danger }]}
        >
          <Text style={{ color: theme.danger }}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const projectId = Number(id);
  const router = useRouter();
  const theme = useTheme();
  const board = useBoard(projectId);
  const sync = useSyncStatus();
  const { api } = useApp();
  const [column, setColumn] = useState<TaskStatus>("todo");
  const groups = groupByStatus(board.tasks);
  const tasks = groups[column];

  const askMove = (task: Task) => {
    const others = STATUSES.filter((s) => s !== task.status);
    Alert.alert(`Move "${task.title}" to`, undefined, [
      ...others.map((s) => ({
        text: STATUS_LABELS[s],
        onPress: () => board.moveToColumn(task.id, s),
      })),
      { text: "Cancel", style: "cancel" as const },
    ]);
  };

  const edit = (task: Task) =>
    router.push({
      pathname: "/tasks/form",
      params: { projectId: String(projectId), id: String(task.id) },
    });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Board" }} />
      <View accessibilityRole="tablist" style={styles.tabs}>
        {STATUSES.map((s) => {
          const selected = s === column;
          return (
            <Pressable
              key={s}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setColumn(s)}
              style={[
                styles.tab,
                { borderColor: selected ? theme.primary : theme.border },
                selected && { backgroundColor: theme.card },
              ]}
            >
              <Text style={{ fontWeight: selected ? "700" : "400" }}>
                {STATUS_LABELS[s]} ({groups[s].length})
              </Text>
            </Pressable>
          );
        })}
      </View>

      <OfflineBanner
        online={sync.online}
        pending={sync.pending}
        dropped={sync.dropped}
        onSync={() => void api?.offline?.flush()}
      />
      {board.notice ? <Banner tone="error">{board.notice}</Banner> : null}
      {board.phase === "error" ? (
        <View style={styles.pad}>
          <Banner tone="error">{board.error ?? "Could not load tasks."}</Banner>
          <Button label="Try again" onPress={() => void board.reload()} />
        </View>
      ) : board.phase === "loading" ? (
        <Text style={styles.pad}>Loading tasks…</Text>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={{ color: theme.subtext }}>No tasks in {STATUS_LABELS[column]}.</Text>
          }
          renderItem={({ item, index }) => (
            <TaskCard
              task={item}
              index={index}
              count={tasks.length}
              waiting={sync.pendingTaskIds.includes(item.id)}
              onStep={(d) => board.step(item.id, d)}
              onMove={() => askMove(item)}
              onEdit={() => edit(item)}
              onDelete={() => void board.remove(item)}
            />
          )}
        />
      )}

      {board.undo ? (
        <View style={[styles.snack, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={styles.snackText}>Deleted &ldquo;{board.undo.title}&rdquo;</Text>
          <Pressable accessibilityRole="button" onPress={board.undoDelete}>
            <Text style={{ color: theme.primary, fontWeight: "700" }}>Undo</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.footer, { borderColor: theme.border, backgroundColor: theme.card }]}>
        <Button
          label="New task"
          onPress={() =>
            router.push({
              pathname: "/tasks/form",
              params: { projectId: String(projectId), status: column },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: 20, gap: 12 },
  tabs: { flexDirection: "row", gap: 8, padding: 12 },
  tab: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  list: { padding: 12, gap: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    minWidth: 56,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  off: { opacity: 0.4 },
  snack: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    margin: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  snackText: { flex: 1, marginRight: 12 },
  footer: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
});

export default withApi(BoardScreen);
