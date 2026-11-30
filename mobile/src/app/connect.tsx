import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import {
  isCleartext,
  normalizeServerUrl,
  testConnection,
  type ConnectionResult,
} from "@/session/server-url";
import { useApp } from "@/state/app";
import { Banner, Button, Field, Text } from "@/ui/components";

export default function ConnectScreen() {
  const router = useRouter();
  const { startDemo, connectToServer } = useApp();
  const [address, setAddress] = useState("");
  const [result, setResult] = useState<ConnectionResult | null>(null);
  const [busy, setBusy] = useState<"demo" | "test" | "connect" | null>(null);

  const baseUrl = normalizeServerUrl(address);

  const runTest = async () => {
    if (!baseUrl) return;
    setBusy("test");
    setResult(await testConnection(baseUrl));
    setBusy(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Welcome to TaskFlow</Text>

      <View style={styles.section}>
        <Text style={styles.heading}>Try the demo</Text>
        <Text>Runs entirely on this phone with sample projects. No server and no account.</Text>
        <Button
          label="Start the demo"
          onPress={() => {
            setBusy("demo");
            void startDemo().finally(() => setBusy(null));
          }}
          busy={busy === "demo"}
          disabled={busy !== null && busy !== "demo"}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Use my server</Text>
        <Text>Enter the address of your TaskFlow API, for example 192.168.1.10:8000.</Text>
        <Field
          label="Server address"
          value={address}
          onChangeText={(t) => {
            setAddress(t);
            setResult(null);
          }}
          placeholder="192.168.1.10:8000"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={
            address.trim() !== "" && !baseUrl
              ? "That does not look like a valid address."
              : undefined
          }
        />
        {baseUrl ? <Text style={styles.small}>API: {baseUrl}</Text> : null}
        {baseUrl && isCleartext(baseUrl) ? (
          <Banner>
            This address uses plain HTTP, so your password is sent without encryption. Use it only
            on a network you trust, such as your own Wi-Fi.
          </Banner>
        ) : null}
        <Button
          label="Test connection"
          variant="secondary"
          onPress={() => void runTest()}
          busy={busy === "test"}
          disabled={!baseUrl || (busy !== null && busy !== "test")}
        />
        {result ? <Banner tone={result.ok ? "info" : "error"}>{result.message}</Banner> : null}
        <Button
          label="Use this server"
          onPress={() => {
            if (!baseUrl) return;
            setBusy("connect");
            void connectToServer(baseUrl)
              .then(() => router.replace("/login"))
              .finally(() => setBusy(null));
          }}
          busy={busy === "connect"}
          disabled={!baseUrl || !result?.ok || (busy !== null && busy !== "connect")}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 20 },
  title: { fontSize: 26, fontWeight: "700" },
  section: { gap: 12 },
  heading: { fontSize: 18, fontWeight: "700" },
  small: { fontSize: 12, opacity: 0.7 },
});
