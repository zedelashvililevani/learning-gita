import { profileStyles } from "@/components/profile-design";
import { ProfileOverview } from "@/components/profile-overview";
import {
  Action,
  workspaceStyles as styles,
  useWorkspaceColors,
} from "@/components/workspace-ui";
import { useGlossary } from "@/hooks/use-glossary";
import { apiUrl, authenticatedFetch } from "@/lib/auth";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

type Member = {
  profile_id: string;
  nickname: string;
  name: string;
  last_name: string;
  idea: string;
  entries: { id: string; abbr: string; short: string }[];
};

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MemberProfile key={id} id={id} />;
}

function MemberProfile({ id }: { id: string }) {
  const colors = useWorkspaceColors();
  const { profileId, retry } = useGlossary();
  const [profile, setProfile] = useState<Member>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const response = await authenticatedFetch(
        apiUrl + "/members/" + encodeURIComponent(id),
      );
      if (!response.ok)
        throw new Error(
          response.status === 404
            ? "Profile unavailable."
            : "Could not load this profile.",
        );
      const member: Member = await response.json();
      if (active) setProfile(member);
    }
    void load().catch((e) => {
      if (active)
        setError(
          e instanceof Error ? e.message : "Could not load this profile.",
        );
    });
    return () => {
      active = false;
    };
  }, [id, attempt]);

  async function block() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await authenticatedFetch(
        apiUrl + "/blocks/" + encodeURIComponent(id),
        { method: "POST" },
      );
      if (!response.ok) throw new Error();
      await retry();
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch {
      setError("Could not block this user. Please try again.");
      setBusy(false);
    }
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.surface }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      data={profile?.entries ?? []}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <View style={profileStyles.row}>
            <Text
              accessibilityRole="header"
              style={[profileStyles.title, { color: colors.ink, flex: 1 }]}
            >
              Profile
            </Text>
            {profile && profile.profile_id !== profileId && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Profile actions"
                accessibilityState={{ expanded: menu }}
                disabled={busy}
                onPress={() => {
                  setMenu(!menu);
                  setError("");
                }}
                style={{
                  minWidth: 48,
                  minHeight: 48,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 22, color: colors.accent }}>•••</Text>
              </Pressable>
            )}
          </View>
          {menu && (
            <View
              style={[styles.card, { borderColor: colors.border, gap: 12 }]}
            >
              <Text style={[styles.section, { color: colors.ink }]}>
                Block this user?
              </Text>
              <Text style={{ color: colors.muted }}>
                This removes your friendship or pending request. Neither of you
                will see the other’s entries or be able to send friend requests.
                You can unblock them in Friends.
              </Text>
              <View style={styles.actions}>
                <Action
                  label={busy ? "Blocking…" : "Block user"}
                  kind="danger"
                  disabled={busy}
                  onPress={block}
                />
                <Action
                  label="Cancel"
                  kind="secondary"
                  disabled={busy}
                  onPress={() => {
                    setMenu(false);
                    setError("");
                  }}
                />
              </View>
            </View>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {error}
            </Text>
          )}
          {profile ? (
            <>
              <ProfileOverview profile={profile} />
              <Text
                accessibilityRole="header"
                style={[styles.section, { color: colors.ink }]}
              >
                Entries ({profile.entries.length})
              </Text>
              {!profile.entries.length && (
                <Text style={{ color: colors.muted }}>No entries yet.</Text>
              )}
            </>
          ) : error ? (
            <Action
              label="Retry"
              onPress={() => {
                setError("");
                setAttempt((n) => n + 1);
              }}
            />
          ) : (
            <Text style={{ color: colors.muted }}>Loading profile…</Text>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="link"
          style={[styles.card, { borderColor: colors.border }]}
          onPress={() =>
            router.navigate({ pathname: "/", params: { entryId: item.id } })
          }
        >
          <Text style={[styles.section, { color: colors.accent }]}>
            {item.abbr}
          </Text>
          <Text style={[styles.body, { color: colors.ink }]}>{item.short}</Text>
        </Pressable>
      )}
    />
  );
}
