import { EntryReport } from "@/components/entry-report";
import { ShareableEntry } from "@/components/shareable-entry";
import { useEntryChecks } from "@/hooks/use-entry-checks";
import { BottomSheet, RNHostView } from "@expo/ui";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Action, workspaceStyles as styles } from "@/components/workspace-ui";

import { type Entry, getEntry, useGlossary } from "@/hooks/use-glossary";

const row = {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
} as const;
const iconButton = {
  minHeight: 44,
  minWidth: 44,
  alignItems: "center",
  justifyContent: "center",
} as const;

export default function MainScreen() {
  const colors = {
    background: "#13091B",
    surface: "#241D2E",
    ink: "#FCF8FF",
    muted: "#D0C4DB",
    border: "#453553",
    accent: "#D5ACFF",
    danger: "#FFB1C2",
  };
  const [detail, setDetail] = useState<Entry | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const {
    value: entries,
    loadFailed,
    retry,
    saving,
    remove,
    profileId,
    mine,
    changeScope,
    sort,
    setSort,
    active,
    setSelected,
    tags,
    query,
    setQuery,
    legacy,
  } = useGlossary();
  const checks = useEntryChecks(profileId);
  const [status, setStatus] = useState<"All" | "Checked" | "Unchecked">("All");
  const { entryId } = useLocalSearchParams<{ entryId?: string }>();
  useEffect(() => {
    if (!entryId) return;
    let active = true;
    getEntry(entryId).then(
      (entry) => {
        if (active) setDetail(entry);
      },
      () => {
        if (!active) return;
        router.setParams({ entryId: undefined });
        Alert.alert(
          "Could not open entry",
          "The entry may no longer be available.",
        );
      },
    );
    return () => {
      active = false;
    };
  }, [entryId]);

  function closeDetail() {
    setDetail(null);
    if (entryId) router.setParams({ entryId: undefined });
  }

  function author(entry: Entry) {
    const id = entry.profileId;
    if (!id) return <Text style={{ color: colors.muted }}>Unknown author</Text>;
    return (
      <Pressable
        accessibilityRole="link"
        style={{ minHeight: 44, justifyContent: "center", flexShrink: 1 }}
        onPress={() => {
          if (detail) closeDetail();
          if (id === profileId) router.navigate("/profile");
          else router.push({ pathname: "/users/[id]", params: { id } });
        }}
      >
        <Text style={{ color: colors.accent, fontWeight: "600" }}>
          {entry.authorNickname ? "@" + entry.authorNickname : "View profile"}
        </Text>
      </Pressable>
    );
  }

  function checkbox(entry: Entry) {
    const checked = !!checks.checked?.has(entry.id);
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={entry.abbr}
        accessibilityState={{ checked, disabled: checks.disabled }}
        disabled={checks.disabled}
        onPress={() => checks.toggle(entry.id)}
        style={iconButton}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            borderWidth: 2,
            borderColor: checked ? colors.accent : colors.muted,
            backgroundColor: checked ? colors.accent : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {checked && (
            <Text style={{ color: colors.background, fontWeight: "900" }}>
              ✓
            </Text>
          )}
        </View>
      </Pressable>
    );
  }

  const [search, setSearch] = useState(query);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim().toLowerCase()), 250);
    return () => clearTimeout(timer);
  }, [search, setQuery]);

  // Older servers return the entire scope as an array.
  const matching = useMemo(
    () =>
      !legacy
        ? (entries ?? [])
        : (entries ?? [])
            .filter(
              (entry) =>
                active.every((tag) => entry.tags.includes(tag)) &&
                [
                  entry.abbr,
                  entry.shortDesc,
                  entry.fullDesc,
                  ...entry.tags,
                ].some((value) => value.toLowerCase().includes(query)),
            )
            .sort((a, b) => {
              const date =
                sort === "newest"
                  ? b.createdAt - a.createdAt
                  : sort === "oldest"
                    ? a.createdAt - b.createdAt
                    : 0;
              return (
                date ||
                a.abbr.localeCompare(b.abbr, undefined, { sensitivity: "base" })
              );
            }),
    [entries, active, query, sort, legacy],
  );

  const filtered = useMemo(() => {
    if (status === "All" || !checks.checked) return matching;
    return matching.filter(
      (entry) => checks.checked?.has(entry.id) === (status === "Checked"),
    );
  }, [matching, checks.checked, status]);

  function chip(
    label: string,
    checked: boolean,
    press: () => void,
    stretch = false,
  ) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected: checked }}
        onPress={press}
        style={[
          iconButton,
          {
            flex: stretch ? 1 : undefined,
            paddingHorizontal: 12,
            borderRadius: 14,
            backgroundColor: checked ? "#7840CF" : colors.surface,
          },
        ]}
      >
        <Text style={{ color: colors.ink, fontWeight: "600" }}>{label}</Text>
      </Pressable>
    );
  }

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
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <FlatList
          contentInsetAdjustmentBehavior="automatic"
          data={filtered}
          refreshing={false}
          onRefresh={retry}
          keyExtractor={(entry) => String(entry.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={{ gap: 15 }}>
              <View style={row}>
                <Text
                  style={{ color: colors.ink, fontSize: 20, fontWeight: "800" }}
                >
                  Learning Gita
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  onPress={() => router.push("/notifications")}
                  style={iconButton}
                >
                  <SymbolView
                    name={{
                      ios: "bell",
                      android: "notifications",
                      web: "notifications",
                    }}
                    tintColor={colors.ink}
                    size={23}
                  />
                </Pressable>
              </View>
              <View style={{ minHeight: 155, justifyContent: "center" }}>
                <Image
                  source={require("../../../assets/images/glossary-book.webp")}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                  style={{
                    position: "absolute",
                    right: 0,
                    height: "100%",
                    width: "57%",
                  }}
                />
                <Text
                  accessibilityRole="header"
                  style={{
                    color: colors.ink,
                    fontSize: 44,
                    fontWeight: "900",
                    letterSpacing: -2,
                  }}
                >
                  Glossary - 1
                </Text>
              </View>
              {entries && (
                <View
                  style={[
                    row,
                    {
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                      paddingHorizontal: 14,
                    },
                  ]}
                >
                  <SymbolView
                    name={{
                      ios: "magnifyingglass",
                      android: "search",
                      web: "search",
                    }}
                    tintColor={colors.muted}
                    size={20}
                  />
                  <TextInput
                    accessibilityLabel="Search entries"
                    placeholder="Search entries"
                    placeholderTextColor={colors.muted}
                    value={search}
                    onChangeText={setSearch}
                    style={{
                      flex: 1,
                      minHeight: 48,
                      color: colors.ink,
                      fontSize: 16,
                    }}
                  />
                </View>
              )}
              <View
                style={[
                  row,
                  {
                    padding: 5,
                    backgroundColor: colors.surface,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: colors.border,
                  },
                ]}
              >
                {[false, true].map((scope) => (
                  <Pressable
                    key={String(scope)}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: mine === scope,
                      disabled: saving,
                    }}
                    disabled={saving}
                    onPress={() => {
                      if (mine !== scope) changeScope(scope);
                    }}
                    style={[
                      iconButton,
                      {
                        flex: 1,
                        borderRadius: 13,
                        backgroundColor:
                          mine === scope ? "#7840CF" : "transparent",
                      },
                    ]}
                  >
                    <Text style={{ color: colors.ink, fontWeight: "700" }}>
                      {scope ? "My entries" : "All entries"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {entries && (
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {(
                    [
                      ["az", "A–Z"],
                      ["newest", "Newest"],
                      ["oldest", "Oldest"],
                    ] as const
                  ).map(([key, label]) =>
                    chip(label, sort === key, () => setSort(key), true),
                  )}
                </View>
              )}
              <View style={{ flexDirection: "row", gap: 6 }}>
                {(["All", "Checked", "Unchecked"] as const).map((label) =>
                  chip(label, status === label, () => setStatus(label), true),
                )}
              </View>
              {!!checks.error && (
                <View>
                  <Text style={{ color: colors.danger }}>{checks.error}</Text>
                  {!checks.checked && (
                    <Action label="Retry" onPress={checks.retry} />
                  )}
                </View>
              )}
              {(tags.length > 0 || active.length > 0) && (
                <ScrollView
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ gap: 6 }}
                  showsHorizontalScrollIndicator={false}
                >
                  {chip("All tags", !active.length, () => setSelected([]))}
                  {tags.map((tag) =>
                    chip("#" + tag, active.includes(tag), () =>
                      setSelected(
                        active.includes(tag)
                          ? active.filter((value) => value !== tag)
                          : [...active, tag],
                      ),
                    ),
                  )}
                </ScrollView>
              )}
              {entries && (
                <View style={row}>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={{
                      color: colors.ink,
                      fontSize: 18,
                      fontWeight: "800",
                    }}
                  >
                    {filtered.length}{" "}
                    {filtered.length === 1 ? "entry" : "entries"}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={saving}
                    onPress={() => {
                      setPendingDelete(null);
                      router.push("/add-entry");
                    }}
                    style={[
                      iconButton,
                      {
                        paddingHorizontal: 16,
                        borderRadius: 13,
                        backgroundColor: "#7840CF",
                      },
                    ]}
                  >
                    <Text style={{ color: colors.ink, fontWeight: "800" }}>
                      ＋ Add entry
                    </Text>
                  </Pressable>
                </View>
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
                  : query || active.length || status !== "All"
                    ? "No matching entries. Try changing your search or filters."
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
              <View style={row}>
                <View style={{ flex: 1 }}>{author(item)}</View>
                {checkbox(item)}
              </View>
              <View style={[row, { alignItems: "flex-start", gap: 12 }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.abbr}, ${item.shortDesc}`}
                  style={({ pressed }) => ({
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 12,
                    opacity: pressed ? 0.7 : 1,
                  })}
                  onPress={() => {
                    Keyboard.dismiss();
                    setExpanded(null);
                    setPendingDelete(null);
                    if (entryId) router.setParams({ entryId: undefined });
                    setDetail(item);
                  }}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={[row, { flexWrap: "wrap", gap: 4 }]}>
                      <Text
                        style={{
                          color: colors.ink,
                          fontWeight: "800",
                          fontSize: 18,
                          flexShrink: 1,
                        }}
                      >
                        {item.abbr}
                      </Text>
                    </View>
                    <Text style={{ color: colors.ink, fontWeight: "600" }}>
                      {item.shortDesc}
                    </Text>
                    <Text numberOfLines={2} style={{ color: colors.muted }}>
                      {item.fullDesc}
                    </Text>
                    {!!item.tags.length && (
                      <Text style={{ color: colors.accent }}>
                        {item.tags.map((tag) => "#" + tag).join("  ")}
                      </Text>
                    )}
                  </View>
                </Pressable>
                {item.profileId === profileId && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Actions for ${item.abbr}`}
                    accessibilityState={{ expanded: expanded === item.id }}
                    style={iconButton}
                    onPress={() => {
                      setPendingDelete(null);
                      setExpanded(expanded === item.id ? null : item.id);
                    }}
                  >
                    <Text style={{ color: colors.ink, fontSize: 21 }}>•••</Text>
                  </Pressable>
                )}
              </View>
              {item.profileId !== profileId ||
              expanded !== item.id ? null : pendingDelete === item.id ? (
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
      <BottomSheet
        isPresented={detail !== null}
        onDismiss={closeDetail}
        snapPoints={["full"]}
        containerColor={colors.surface}
      >
        <RNHostView>
          <View style={{ flex: 1 }}>
            <View style={row}>
              {detail && checkbox(detail)}
              <View style={{ flex: 1 }}>{detail && author(detail)}</View>
              <Pressable
                accessibilityRole="button"
                onPress={closeDetail}
                style={iconButton}
              >
                <Text style={{ color: colors.accent, fontWeight: "700" }}>
                  Close
                </Text>
              </Pressable>
            </View>
            {!!checks.error && (
              <Text style={{ color: colors.danger }}>{checks.error}</Text>
            )}
            {detail && (
              <ScrollView
                key={detail.id}
                removeClippedSubviews={false}
                automaticallyAdjustKeyboardInsets
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  gap: 16,
                  paddingTop: 12,
                  paddingBottom: 48,
                }}
              >
                <ShareableEntry id={detail.id}>
                  <Text
                    selectable
                    accessibilityRole="header"
                    style={{
                      color: colors.ink,
                      fontSize: 30,
                      fontWeight: "900",
                    }}
                  >
                    {detail.abbr}
                  </Text>
                  <Text
                    selectable
                    style={{
                      color: colors.ink,
                      fontSize: 20,
                      fontWeight: "600",
                    }}
                  >
                    {detail.shortDesc}
                  </Text>
                  {!!detail.fullDesc && (
                    <Text
                      selectable
                      style={{
                        color: colors.muted,
                        fontSize: 17,
                        lineHeight: 26,
                      }}
                    >
                      {detail.fullDesc}
                    </Text>
                  )}
                  {!!detail.tags.length && (
                    <Text
                      selectable
                      style={{ color: colors.accent, lineHeight: 24 }}
                    >
                      {detail.tags.map((tag) => "#" + tag).join("  ")}
                    </Text>
                  )}
                </ShareableEntry>
                <EntryReport id={detail.id} />
              </ScrollView>
            )}
          </View>
        </RNHostView>
      </BottomSheet>
    </SafeAreaView>
  );
}
