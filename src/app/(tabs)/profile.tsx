import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Action,
  Field,
  workspaceStyles as styles,
  useWorkspaceColors,
} from "@/components/workspace-ui";

import { useSavedValue } from "@/hooks/use-saved-value";

const initialProfile = { name: "", lastName: "", email: "", idea: "" };

export default function ProfileScreen() {
  const colors = useWorkspaceColors();
  const {
    value: profile,
    loadFailed,
    retry,
    saving,
    save: saveProfile,
  } = useSavedValue("learning-gita.profile.v1", initialProfile);
  const [draft, setDraft] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    const email = draft.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    try {
      if (
        await saveProfile({
          name: draft.name.trim(),
          lastName: draft.lastName.trim(),
          email,
          idea: draft.idea.trim(),
        })
      ) {
        setEditing(false);
      }
    } catch {
      setError("Could not save your profile. Try again.");
    }
  }

  const fields = [
    { key: "name", label: "Name" },
    { key: "lastName", label: "Last name" },
    { key: "email", label: "Email" },
    { key: "idea", label: "Idea description" },
  ] as const;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.tint,
                borderColor: colors.tint,
                gap: 8,
              },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.ink }]}
            >
              Profile
            </Text>
            <Text selectable style={[styles.body, { color: colors.muted }]}>
              Profile ID · 001
            </Text>
          </View>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {!profile && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: loadFailed ? colors.danger : colors.muted }}
              >
                {loadFailed
                  ? "Could not load your profile."
                  : "Loading profile…"}
              </Text>
            )}
            {loadFailed && (
              <Action label="Retry" kind="secondary" onPress={retry} />
            )}
            {profile &&
              fields.map(({ key, label }) =>
                editing ? (
                  <Field
                    key={key}
                    label={label}
                    value={draft[key]}
                    editable={!saving}
                    multiline={key === "idea"}
                    autoCapitalize={
                      key === "email"
                        ? "none"
                        : key === "idea"
                          ? "sentences"
                          : "words"
                    }
                    keyboardType={key === "email" ? "email-address" : "default"}
                    onChangeText={(value) =>
                      setDraft({ ...draft, [key]: value })
                    }
                  />
                ) : (
                  <View key={key} style={{ gap: 4 }}>
                    <Text style={{ color: colors.muted, fontWeight: "600" }}>
                      {label}
                    </Text>
                    <Text
                      selectable
                      style={[styles.body, { color: colors.ink }]}
                    >
                      {profile[key] || "Not set"}
                    </Text>
                  </View>
                ),
              )}
            {editing && !!error && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: colors.danger }}
              >
                {error}
              </Text>
            )}
            {profile && (
              <View style={styles.actions}>
                {editing ? (
                  <>
                    <Action
                      label={saving ? "Saving…" : "Save profile"}
                      disabled={saving}
                      onPress={save}
                    />
                    <Action
                      label="Cancel"
                      disabled={saving}
                      kind="secondary"
                      onPress={() => setEditing(false)}
                    />
                  </>
                ) : (
                  <Action
                    label="Edit profile"
                    onPress={() => {
                      console.log("Edit profile pressed");
                      setDraft(profile);
                      setError("");
                      setEditing(true);
                    }}
                  />
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
