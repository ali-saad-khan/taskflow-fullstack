import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { useAutoSync } from "@/hooks/use-sync";
import { AppProvider, useApp } from "@/state/app";
import { useTheme } from "@/ui/theme";

/** Sends the user to the right place whenever the session changes. */
function useSessionRedirect() {
  const { session } = useApp();
  const segments = useSegments();
  const router = useRouter();
  const first = segments[0] as string | undefined;

  useEffect(() => {
    if (session.status === "loading") return;
    const onAuthScreen = first === "connect" || first === "login" || first === "register";
    if (session.status === "needs-connection" && first !== "connect") router.replace("/connect");
    else if (session.status === "signed-out" && !onAuthScreen) router.replace("/login");
    else if (session.status === "signed-in" && (onAuthScreen || first === undefined)) {
      router.replace("/projects");
    }
  }, [session.status, first, router]);
}

function Shell() {
  const theme = useTheme();
  const { session } = useApp();
  useSessionRedirect();
  useAutoSync();

  if (session.status === "loading") {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.background,
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.card },
          headerTintColor: theme.text,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="connect" options={{ title: "Connect" }} />
        <Stack.Screen name="login" options={{ title: "Sign in", headerBackVisible: false }} />
        <Stack.Screen name="register" options={{ title: "Create account" }} />
        <Stack.Screen
          name="projects/index"
          options={{ title: "Projects", headerBackVisible: false }}
        />
        <Stack.Screen name="projects/form" options={{ title: "Project", presentation: "modal" }} />
        <Stack.Screen name="projects/[id]" options={{ title: "Board" }} />
        <Stack.Screen name="tasks/form" options={{ title: "Task", presentation: "modal" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
