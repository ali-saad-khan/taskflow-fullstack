import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { Project } from "@/board/types";
import { useApi, useApp, withApi } from "@/state/app";
import { Banner, Text } from "@/ui/components";
import { toFormError } from "@/ui/errors";

/** Placeholder until Phase 3 adds the Kanban board. */
function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useApi();
  const { guard } = useApp();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void guard(api.projects.get(Number(id)))
      .then((p) => !cancelled && setProject(p))
      .catch((e: unknown) => !cancelled && setError(toFormError(e).message));
    return () => {
      cancelled = true;
    };
  }, [api, guard, id]);

  return (
    <View style={styles.container}>
      {error ? <Banner tone="error">{error}</Banner> : null}
      {project ? (
        <>
          <Text style={styles.title}>{project.name}</Text>
          <Text>{project.tasks_count ?? 0} tasks. The board arrives in Phase 3.</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 10 },
  title: { fontSize: 22, fontWeight: "700" },
});

export default withApi(ProjectScreen);
