import { SymbolView } from "expo-symbols";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Image, KeyboardAvoidingView, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Action,
  workspaceStyles as styles,
} from "@/components/workspace-ui";

import { useGlossary } from "@/hooks/use-glossary";

const row = { flexDirection: "row", justifyContent: "space-between", alignItems: "center" } as const;
const iconButton = { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" } as const;

export default function MainScreen() {
  const colors = { background: "#13091B", surface: "#241D2E", ink: "#FCF8FF", muted: "#D0C4DB", border: "#453553", tint: "#3A2850", accent: "#D5ACFF", danger: "#FFB1C2" };
  const [expanded, setExpanded] = useState<string | null>(null);
  const {
    value: entries,
    loadFailed,
    retry,
    saving,
    remove, profileId, mine, changeScope,
  } = useGlossary();
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const query = search.trim().toLowerCase();
  const filtered = (entries ?? []).filter(({ abbr, shortDesc, fullDesc }) =>
    [abbr, shortDesc, fullDesc].some((value) =>
      value.toLowerCase().includes(query),
    ),
  );

  async function deleteEntry(id: string) {
    if (!entries) return;

    setDeleteError("");
    try {
      if (await remove(id)) {
        setPendingDelete(null);
      }
    } catch {
      setDeleteError("Could not delete this entry. Try again.");
    }
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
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
            <View style={{ gap: 15 }}>
              <View style={row}>
                <Text style={{ color: colors.ink, fontSize: 20, fontWeight: "800" }}>Learning Gita</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push("/notifications")} style={iconButton}>
                  <SymbolView name={{ ios: "bell", android: "notifications", web: "notifications" }} tintColor={colors.ink} size={23} />
                </Pressable>
              </View>
              <View style={{ minHeight: 155, justifyContent: "center" }}>
                <Image source={require("../../../assets/images/glossary-book.webp")} resizeMode="contain" accessibilityIgnoresInvertColors
                  style={{ position: "absolute", right: 0, height: "100%", width: "57%" }} />
                <Text accessibilityRole="header" style={{ color: colors.ink, fontSize: 44, fontWeight: "900", letterSpacing: -2 }}>Glossary</Text>
              </View>
              {entries && <View style={[row, { borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14 }]}>
                <SymbolView name={{ ios: "magnifyingglass", android: "search", web: "search" }} tintColor={colors.muted} size={20} />
                <TextInput accessibilityLabel="Search entries" placeholder="Search entries" placeholderTextColor={colors.muted}
                  value={search} onChangeText={setSearch} style={{ flex: 1, minHeight: 48, color: colors.ink, fontSize: 16 }} />
              </View>}
              <View style={[row, { padding: 5, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border }]}>
                {[false, true].map(scope => <Pressable key={String(scope)} accessibilityRole="button" accessibilityState={{ selected: mine === scope, disabled: saving }}
                  disabled={saving} onPress={() => { if (mine !== scope) changeScope(scope); }}
                  style={[iconButton, { flex: 1, borderRadius: 13, backgroundColor: mine === scope ? "#7840CF" : "transparent" }]}>
                  <Text style={{ color: colors.ink, fontWeight: "700" }}>{scope ? "My entries" : "All entries"}</Text>
                </Pressable>)}
              </View>
              {entries && <View style={row}>
                <Text accessibilityLiveRegion="polite" style={{ color: colors.ink, fontSize: 18, fontWeight: "800" }}>
                  {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
                </Text>
                <Pressable accessibilityRole="button" disabled={saving} onPress={() => {
                  setPendingDelete(null);
                  router.push("/add-entry");
                }} style={[iconButton, { paddingHorizontal: 16, borderRadius: 13, backgroundColor: "#7840CF" }]}>
                  <Text style={{ color: colors.ink, fontWeight: "800" }}>＋ Add entry</Text>
                </Pressable>
              </View>}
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
              <View style={[row, { alignItems: "flex-start", gap: 12 }]}>
                <View style={{ backgroundColor: colors.tint, borderRadius: 12, width: 54, minHeight: 52, alignItems: "center", justifyContent: "center", padding: 4 }}>
                  <Text numberOfLines={1} style={{ color: colors.accent, fontWeight: "900" }}>{item.abbr}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={[row, { flexWrap: "wrap", gap: 4 }]}>
                    <Text selectable style={{ color: colors.ink, fontWeight: "800", fontSize: 18, flexShrink: 1 }}>{item.abbr}</Text>
                    <Text style={{ color: colors.muted, flexShrink: 1 }}>{item.authorNickname ? `@${item.authorNickname}` : "Unknown author"}</Text>
                  </View>
                  <Text selectable style={{ color: colors.ink, fontWeight: "600" }}>{item.shortDesc}</Text>
                  <Text selectable style={{ color: colors.muted }}>{item.fullDesc}</Text>
                </View>
                {item.profileId === profileId && <Pressable accessibilityRole="button" accessibilityLabel={`Actions for ${item.abbr}`}
                  accessibilityState={{ expanded: expanded === item.id }} style={iconButton}
                  onPress={() => {
                    setPendingDelete(null);
                    setExpanded(expanded === item.id ? null : item.id);
                  }}>
                  <Text style={{ color: colors.ink, fontSize: 21 }}>•••</Text>
                </Pressable>}
              </View>
              {item.profileId !== profileId || expanded !== item.id ? null : pendingDelete === item.id ? (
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
