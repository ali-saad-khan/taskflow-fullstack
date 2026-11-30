import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import {
  PRIORITIES,
  STATUSES,
  STATUS_LABELS,
  type TaskPriority,
  type TaskStatus,
} from "@/board/types";
import { useApi, useApp, withApi } from "@/state/app";
import { Banner, Button, Field, Text } from "@/ui/components";
import { toFormError, type FormError } from "@/ui/errors";
import { useTheme } from "@/ui/theme";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  names,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange(v: T): void;
  names: Record<T, string>;
}) {
  const theme = useTheme();
  return (
    <View style={styles.choiceBlock}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((o) => {
          const selected = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o)}
              style={[
                styles.choice,
                { borderColor: selected ? theme.primary : theme.border },
                selected && { backgroundColor: theme.card },
              ]}
            >
              <Text style={{ fontWeight: selected ? "700" : "400" }}>{names[o]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Create a task (`?projectId=`, optional `&status=`) or edit one (`&id=`). */
function TaskFormScreen() {
  const params = useLocalSearchParams<{ projectId: string; id?: string; status?: string }>();
  const projectId = Number(params.projectId);
  const taskId = params.id ? Number(params.id) : null;
  const router = useRouter();
  const api = useApi();
  const { guard } = useApp();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [status, setStatus] = useState<TaskStatus>(
    (STATUSES as readonly string[]).includes(params.status ?? "")
      ? (params.status as TaskStatus)
      : "todo",
  );
  const [due, setDue] = useState("");
  const [loading, setLoading] = useState(taskId !== null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  useEffect(() => {
    if (taskId === null) return;
    let cancelled = false;
    void (async () => {
      try {
        const task = (await guard(api.tasks.list(projectId))).find((t) => t.id === taskId);
        if (cancelled) return;
        if (!task) {
          setError({ message: "This task no longer exists.", fields: {} });
          return;
        }
        setTitle(task.title);
        setDescription(task.description ?? "");
        setPriority(task.priority);
        setStatus(task.status);
        setDue(task.due_date ?? "");
      } catch (e) {
        if (!cancelled) setError(toFormError(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, guard, projectId, taskId]);

  const dueInvalid = due.trim() !== "" && !DATE.test(due.trim());

  const save = async () => {
    setBusy(true);
    setError(null);
    const input = {
      title: title.trim(),
      description: description.trim() === "" ? null : description.trim(),
      priority,
      status,
      due_date: due.trim() === "" ? null : due.trim(),
    };
    try {
      if (taskId === null) await guard(api.tasks.create(projectId, input));
      else await guard(api.tasks.update(taskId, input));
      router.back();
    } catch (e) {
      setError(toFormError(e));
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {error?.message ? <Banner tone="error">{error.message}</Banner> : null}
      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        editable={!loading}
        maxLength={160}
        error={error?.fields.title}
      />
      <Field
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        editable={!loading}
        multiline
        style={{ minHeight: 96, textAlignVertical: "top", paddingTop: 12 }}
        error={error?.fields.description}
      />
      <Choice<TaskPriority>
        label="Priority"
        options={PRIORITIES}
        value={priority}
        onChange={setPriority}
        names={{ low: "Low", medium: "Medium", high: "High" }}
      />
      <Choice<TaskStatus>
        label="Column"
        options={STATUSES}
        value={status}
        onChange={setStatus}
        names={STATUS_LABELS}
      />
      <Field
        label="Due date (YYYY-MM-DD, optional)"
        value={due}
        onChangeText={setDue}
        editable={!loading}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        error={dueInvalid ? "Use the format 2026-12-31." : error?.fields.due_date}
      />
      <Button
        label={taskId === null ? "Create task" : "Save changes"}
        onPress={() => void save()}
        busy={busy}
        disabled={loading || title.trim() === "" || dueInvalid}
      />
      <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  label: { fontSize: 14, fontWeight: "600" },
  choiceBlock: { gap: 6 },
  choices: { flexDirection: "row", gap: 8 },
  choice: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default withApi(TaskFormScreen);
