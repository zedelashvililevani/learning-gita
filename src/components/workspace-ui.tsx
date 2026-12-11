import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
  type TextInputProps,
} from "react-native";

const light = {
  background: "#F4F5FB",
  surface: "#FFFFFF",
  ink: "#19182D",
  muted: "#57586D",
  border: "#DDDDEC",
  accent: "#5040BF",
  tint: "#EDE9FD",
  danger: "#A72A42",
};

const dark = {
  background: "#161526",
  surface: "#222136",
  ink: "#F5F3FF",
  muted: "#BCB9D4",
  border: "#403D58",
  accent: "#C3B5FF",
  tint: "#332961",
  danger: "#FF9CAC",
};

export function useWorkspaceColors() {
  return useColorScheme() === "dark" ? dark : light;
}

export function Field({
  label,
  multiline,
  ...props
}: TextInputProps & { label: string }) {
  const colors = useWorkspaceColors();

  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: colors.ink, fontWeight: "600", fontSize: 14 }}>
        {label}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        multiline={multiline}
        placeholderTextColor={colors.muted}
        autoCapitalize={props.autoCapitalize ?? (multiline ? "sentences" : "words")}
        autoCorrect={false}
        style={[
          styles.input,
          {
            color: colors.ink,
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
          multiline && { minHeight: 96, textAlignVertical: "top" },
        ]}
      />
    </View>
  );
}

export function Action({
  label,
  onPress,
  kind = "primary",
  accessibilityLabel,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "danger";
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const colors = useWorkspaceColors();
  const foreground = {
    primary: "#FFFFFF",
    secondary: colors.accent,
    danger: colors.danger,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: kind === "primary" ? "#5040BF" : colors.background,
          opacity: pressed || disabled ? 0.72 : 1,
        },
      ]}
    >
      <Text
        style={{
          color: foreground[kind],
          fontWeight: "700",
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const workspaceStyles = StyleSheet.create({
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 680,
    padding: 20,
    paddingBottom: 32,
    gap: 18,
  },
  title: { fontSize: 34, fontWeight: "800", letterSpacing: -1 },
  section: { fontSize: 20, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  card: {
    padding: 18,
    gap: 14,
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: 1,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: "center",
    borderRadius: 12,
  },
});
