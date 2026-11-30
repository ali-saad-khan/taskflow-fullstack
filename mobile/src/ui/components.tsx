import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from "react-native";

import { useTheme } from "./theme";

export function Text({ style, ...props }: TextProps) {
  const theme = useTheme();
  return <RNText {...props} style={[{ color: theme.text }, style]} />;
}

interface ButtonProps {
  label: string;
  onPress(): void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  busy?: boolean;
}

/** A 48 dp touch target with a text label (never colour alone). */
export function Button({ label, onPress, variant = "primary", disabled, busy }: ButtonProps) {
  const theme = useTheme();
  const off = disabled || busy;
  const bg = variant === "primary" ? theme.primary : "transparent";
  const fg =
    variant === "primary" ? theme.onPrimary : variant === "danger" ? theme.danger : theme.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: variant === "primary" ? bg : fg },
        off && styles.off,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <RNText style={[styles.buttonText, { color: fg }]}>{label}</RNText>
      )}
    </Pressable>
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
}

export function Field({ label, error, style, ...props }: FieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.subtext}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: theme.input,
            color: theme.text,
            borderColor: error ? theme.danger : theme.border,
          },
          style,
        ]}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Banner({
  tone = "info",
  children,
}: {
  tone?: "info" | "error";
  children: ReactNode;
}) {
  const theme = useTheme();
  const color = tone === "error" ? theme.danger : theme.subtext;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.banner, { borderColor: color, backgroundColor: theme.card }]}
    >
      <Text style={{ color }}>{children}</Text>
    </View>
  );
}

/** Shown while the server is unreachable or changes are waiting to be sent. */
export function OfflineBanner({
  online,
  pending,
  dropped,
  onSync,
}: {
  online: boolean;
  pending: number;
  dropped: number;
  onSync(): void;
}) {
  const theme = useTheme();
  if (online && pending === 0 && dropped === 0) return null;
  const parts: string[] = [];
  if (!online) parts.push("You are offline. Showing saved data.");
  if (pending > 0) parts.push(`${pending} change${pending === 1 ? "" : "s"} waiting to sync.`);
  if (online && dropped > 0) {
    parts.push(`${dropped} change${dropped === 1 ? " was" : "s were"} rejected by the server.`);
  }
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          borderColor: theme.subtext,
          backgroundColor: theme.card,
          marginHorizontal: 12,
          marginBottom: 8,
        },
      ]}
    >
      <Text>{parts.join(" ")}</Text>
      {pending > 0 ? (
        <Pressable accessibilityRole="button" onPress={onSync} style={styles.syncLink}>
          <Text style={{ color: theme.primary, fontWeight: "700" }}>Sync now</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  syncLink: { minHeight: 44, justifyContent: "center" },
  button: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 16, fontWeight: "600" },
  off: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 16 },
  error: { fontSize: 13 },
  banner: { borderWidth: 1, borderRadius: 10, padding: 12 },
});
