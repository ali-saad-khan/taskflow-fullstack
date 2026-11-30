import { Link } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "@/state/app";
import { Banner, Button, Field, Text } from "@/ui/components";
import { toFormError, type FormError } from "@/ui/errors";

export default function LoginScreen() {
  const { signIn, disconnect, session } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn({ email: email.trim(), password });
    } catch (e) {
      setError(toFormError(e));
      setBusy(false);
    }
  };

  const server = session.config?.mode === "server" ? session.config.baseUrl : null;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {server ? <Text style={styles.small}>Server: {server}</Text> : null}
      {error?.message ? <Banner tone="error">{error.message}</Banner> : null}
      <View style={styles.form}>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
          error={error?.fields.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          error={error?.fields.password}
        />
        <Button
          label="Sign in"
          onPress={() => void submit()}
          busy={busy}
          disabled={!email || !password}
        />
      </View>
      <Link href="/register" style={styles.link}>
        <Text style={styles.linkText}>Create an account</Text>
      </Link>
      <Button label="Change server" variant="secondary" onPress={() => void disconnect()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  form: { gap: 14 },
  small: { fontSize: 12, opacity: 0.7 },
  link: { paddingVertical: 12 },
  linkText: { fontWeight: "600" },
});
