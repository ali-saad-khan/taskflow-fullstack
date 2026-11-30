import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";

import { useApi, useApp, withApi } from "@/state/app";
import { Banner, Button, Field } from "@/ui/components";
import { toFormError, type FormError } from "@/ui/errors";

/** Create a project, or edit one when `?id=` is given. */
function ProjectFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const projectId = id ? Number(id) : null;
  const router = useRouter();
  const api = useApi();
  const { guard } = useApp();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(projectId !== null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  useEffect(() => {
    if (projectId === null) return;
    let cancelled = false;
    void (async () => {
      try {
        const p = await guard(api.projects.get(projectId));
        if (cancelled) return;
        setName(p.name);
        setDescription(p.description ?? "");
      } catch (e) {
        if (!cancelled) setError(toFormError(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, guard, projectId]);

  const save = async () => {
    setBusy(true);
    setError(null);
    const input = {
      name: name.trim(),
      description: description.trim() === "" ? null : description.trim(),
    };
    try {
      if (projectId === null) await guard(api.projects.create(input));
      else await guard(api.projects.update(projectId, input));
      router.back();
    } catch (e) {
      setError(toFormError(e));
      setBusy(false);
    }
  };

  const remove = () => {
    if (projectId === null) return;
    Alert.alert("Delete this project?", "All of its tasks will be deleted too.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void guard(api.projects.remove(projectId))
            .then(() => router.back())
            .catch((e: unknown) => setError(toFormError(e)));
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {error?.message ? <Banner tone="error">{error.message}</Banner> : null}
      <View style={styles.form}>
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          editable={!loading}
          error={error?.fields.name}
          maxLength={120}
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
        <Button
          label={projectId === null ? "Create project" : "Save changes"}
          onPress={() => void save()}
          busy={busy}
          disabled={loading || name.trim() === ""}
        />
        {projectId !== null ? (
          <Button label="Delete project" variant="danger" onPress={remove} />
        ) : null}
        <Button label="Cancel" variant="secondary" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  form: { gap: 14 },
});

export default withApi(ProjectFormScreen);
