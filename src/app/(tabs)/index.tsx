import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Action,
  Field,
  workspaceStyles as styles,
  useWorkspaceColors,
} from "@/components/workspace-ui";

import { useGlossary } from "@/hooks/use-glossary";

export default function MainScreen() {
  const colors = useWorkspaceColors();
  const {
    value: entries,
    loadFailed,
    retry,
    saving,
    save: saveEntries,
  } = useGlossary();
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const query = search.trim().toLowerCase();
  const filtered = (entries ?? []).filter(({ abbr, shortDesc, fullDesc }) =>
    [abbr, shortDesc, fullDesc].some((value) =>
      value.toLowerCase().includes(query),
    ),
  );

  async function deleteEntry(id: number) {
    if (!entries) return;

    setDeleteError("");
    try {
      if (await saveEntries(entries.filter((entry) => entry.id !== id))) {
        setPendingDelete(null);
      }
    } catch {
      setDeleteError("Could not delete this entry. Try again.");
    }
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <FlatList
          contentInsetAdjustmentBehavior="automatic"
          data={filtered}
          keyExtractor={(entry) => String(entry.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={{ gap: 18, paddingBottom: 2 }}>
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
                  Glossary
                </Text>
                <View style={styles.actions}>
                  {entries && (
                    <Action
                      label="+ Add entry"
                      disabled={saving}
                      onPress={() => {
                        setPendingDelete(null);
                        router.push("/add-entry");
                      }}
                    />
                  )}
                </View>
              </View>
              {entries && (
                <Field
                  label="Search entries"
                  placeholder="Search abbreviations or descriptions"
                  value={search}
                  onChangeText={setSearch}
                />
              )}
              {entries && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: colors.muted }}
                >
                  {filtered.length}{" "}
                  {filtered.length === 1 ? "entry" : "entries"}
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            loadFailed ? (
              <View style={{ gap: 8 }}>
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: colors.danger }}
                >
                  Could not load entries.
                </Text>
                <Action label="Retry" kind="secondary" onPress={retry} />
              </View>
            ) : (
              <Text style={[styles.body, { color: colors.muted }]}>
                {!entries
                  ? "Loading entries…"
                  : query
                    ? "No matching entries. Try another search."
                    : "Add an entry to start your glossary."}
              </Text>
            )
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={{
                  alignSelf: "flex-start",
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: colors.tint,
                }}
              >
                <Text
                  selectable
                  style={{ color: colors.accent, fontWeight: "800" }}
                >
                  {item.abbr}
                </Text>
              </View>
              <Text selectable style={[styles.section, { color: colors.ink }]}>
                {item.shortDesc}
              </Text>
              <Text selectable style={[styles.body, { color: colors.muted }]}>
                {item.fullDesc}
              </Text>
              {pendingDelete === item.id ? (
                <View style={{ gap: 8 }}>
                  <Text style={{ color: colors.ink }}>Delete this entry?</Text>
                  {!!deleteError && (
                    <Text
                      accessibilityLiveRegion="polite"
                      style={{ color: colors.danger }}
                    >
                      {deleteError}
                    </Text>
                  )}
                  <View style={styles.actions}>
                    <Action
                      label={saving ? "Deleting…" : "Confirm delete"}
                      disabled={saving}
                      kind="danger"
                      onPress={() => deleteEntry(item.id)}
                    />
                    <Action
                      label="Cancel"
                      disabled={saving}
                      kind="secondary"
                      onPress={() => setPendingDelete(null)}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.actions}>
                  <Action
                    label="Edit"
                    accessibilityLabel={`Edit ${item.abbr}`}
                    kind="secondary"
                    disabled={saving}
                    onPress={() => {
                      setPendingDelete(null);
                      router.push({
                        pathname: "/add-entry",
                        params: { id: String(item.id) },
                      });
                    }}
                  />
                  <Action
                    label="Delete"
                    accessibilityLabel={`Delete ${item.abbr}`}
                    kind="danger"
                    disabled={saving}
                    onPress={() => {
                      setDeleteError("");
                      setPendingDelete(item.id);
                    }}
                  />
                </View>
              )}
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
