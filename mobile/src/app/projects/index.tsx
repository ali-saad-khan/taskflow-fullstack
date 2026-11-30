import { useRouter } from "expo-router";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { Project } from "@/board/types";
import { useProjects } from "@/hooks/use-projects";
import { useApi, useApp, withApi } from "@/state/app";
import { useSyncStatus } from "@/hooks/use-sync";
import { Banner, Button, OfflineBanner, Text } from "@/ui/components";
import { toFormError } from "@/ui/errors";
import { useTheme } from "@/ui/theme";

function ProjectsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const api = useApi();
  const { session, signOut, disconnect, guard } = useApp();
  const sync = useSyncStatus();
  const { phase, projects, error, refreshing, reload, retry } = useProjects();

  const remove = (project: Project) => {
    Alert.alert(
      `Delete "${project.name}"?`,
      "The project and all of its tasks will be deleted. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void guard(api.projects.remove(project.id))
              .then(retry)
              .catch((e: unknown) => Alert.alert("Could not delete", toFormError(e).message ?? ""));
          },
        },
      ],
    );
  };

  const actions = (project: Project) => {
    Alert.alert(project.name, undefined, [
      {
        text: "Edit",
        onPress: () =>
          router.push({ pathname: "/projects/form", params: { id: String(project.id) } }),
      },
      { text: "Delete", style: "destructive", onPress: () => remove(project) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const footer = (
    <View style={styles.footer}>
      <Text style={styles.small}>
        {session.user ? `Signed in as ${session.user.email}` : "Signed in"}
        {session.config?.mode === "demo" ? " (demo mode)" : ""}
      </Text>
      <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
      <Button label="Change server" variant="secondary" onPress={() => void disconnect()} />
    </View>
  );

  if (phase === "loading") {
    return (
      <View style={styles.center}>
        <Text>Loading projects…</Text>
      </View>
    );
  }

  if (phase === "error") {
    return (
      <View style={styles.center}>
        <Banner tone="error">{error ?? "Could not load projects."}</Banner>
        <Button label="Try again" onPress={() => void retry()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={projects}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void reload()} />}
        ListHeaderComponent={
          <>
            <OfflineBanner
              online={sync.online}
              pending={sync.pending}
              dropped={sync.dropped}
              onSync={() => void api.offline?.flush()}
            />
            {error ? <Banner tone="error">{error}</Banner> : null}
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No projects yet</Text>
            <Text style={{ color: theme.subtext }}>
              Create your first project to start a board.
            </Text>
          </View>
        }
        ListFooterComponent={footer}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.tasks_count ?? 0} tasks. Tap to open, long-press for options.`}
            onPress={() => router.push(`/projects/${item.id}`)}
            onLongPress={() => actions(item)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.name}>{item.name}</Text>
            {item.description ? (
              <Text style={{ color: theme.subtext }} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
            <Text style={[styles.small, { color: theme.subtext }]}>
              {item.tasks_count ?? 0} {item.tasks_count === 1 ? "task" : "tasks"}
            </Text>
          </Pressable>
        )}
      />
      <View style={[styles.bar, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Button label="New project" onPress={() => router.push("/projects/form")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  center: { flex: 1, padding: 20, gap: 16, justifyContent: "center" },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 6, minHeight: 72 },
  name: { fontSize: 18, fontWeight: "700" },
  small: { fontSize: 12 },
  empty: { padding: 24, gap: 8, alignItems: "center" },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  footer: { gap: 10, paddingTop: 16 },
  bar: { padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
});

export default withApi(ProjectsScreen);
