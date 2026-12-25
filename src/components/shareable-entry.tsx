import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import { apiUrl, authenticatedFetch } from "@/lib/auth";
import { shareEntry } from "@/lib/share-entry";
import { Action } from "./workspace-ui";

export function ShareableEntry({ id, children }: { id: string; children: ReactNode }) {
  const content = useRef<ComponentRef<typeof View>>(null);
  const pending = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => pending.current?.abort(), []);

  async function share() {
    if (pending.current || !content.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const response = await authenticatedFetch(
        apiUrl + "/glossary/" + encodeURIComponent(id) + "/share",
        { signal: controller.signal },
      );
      if (!response.ok) {
        setError(response.status === 404 ? "This entry is unavailable." : "Could not create a link. Try again.");
        return;
      }
      const { url } = await response.json();
      if (typeof url !== "string" || !url.startsWith("https://")) throw new Error();
      if (!content.current || controller.signal.aborted) return;
      const image = await captureRef(content, { format: "png", result: "data-uri" });
      if (!controller.signal.aborted) await shareEntry(image, url);
    } catch (err) {
      if (!controller.signal.aborted && !(err instanceof Error && err.name === "AbortError")) {
        setError("Could not share this entry. Please try again.");
      }
    } finally {
      pending.current = null;
      setBusy(false);
    }
  }

  return (
    <>
      <View ref={content} collapsable={false} style={{ padding: 18, gap: 16, backgroundColor: "#241D2E" }}>
        {children}
      </View>
      <Action label={busy ? "Preparing…" : "Share entry"} disabled={busy} onPress={share} />
      {!!error && <Text accessibilityRole="alert" style={{ color: "#FFB1C2" }}>{error}</Text>}
    </>
  );
}
