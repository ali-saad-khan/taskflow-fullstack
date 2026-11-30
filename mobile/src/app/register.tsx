import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "@/state/app";
import { Banner, Button, Field } from "@/ui/components";
import { toFormError, type FormError } from "@/ui/errors";

export default function RegisterScreen() {
  const { signUp } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormError | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: confirmation,
      });
    } catch (e) {
      setError(toFormError(e));
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {error?.message ? <Banner tone="error">{error.message}</Banner> : null}
      <View style={styles.form}>
        <Field label="Name" value={name} onChangeText={setName} error={error?.fields.name} />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          error={error?.fields.email}
        />
        <Field
          label="Password (at least 8 characters)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          error={error?.fields.password}
        />
        <Field
          label="Confirm password"
          value={confirmation}
          onChangeText={setConfirmation}
          secureTextEntry
        />
        <Button label="Create account" onPress={() => void submit()} busy={busy} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  form: { gap: 14 },
});
