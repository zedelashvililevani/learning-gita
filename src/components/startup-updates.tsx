import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 3000));

export function StartupUpdates({ onReady }: { onReady: (ready: true) => void }) {
  const [message, setMessage] = useState("Checking for updates…");
  const { isChecking, isUpdateAvailable, isDownloading, isUpdatePending, downloadProgress } =
    Updates.useUpdates();

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled || Updates.isEmergencyLaunch) {
      onReady(true);
      return;
    }

    let active = true;
    // A stalled connection must not lock the user out of the installed app.
    const timeout = setTimeout(() => {
      active = false;
      onReady(true);
    }, 60000);

    async function start() {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!active) return;
        if (!check.isAvailable && !check.isRollBackToEmbedded) {
          onReady(true);
          return;
        }

        setMessage("Update available. Starting in 3 seconds…");
        await pause();
        if (!active) return;

        setMessage("Downloading update…");
        const result = await Updates.fetchUpdateAsync();
        if (!active) return;
        clearTimeout(timeout);
        if (!result.isNew && !result.isRollBackToEmbedded) {
          onReady(true);
          return;
        }

        setMessage("Update ready. Restarting in 3 seconds…");
        await pause();
        if (active) await Updates.reloadAsync();
      } catch (error) {
        console.warn("Startup update failed", error);
        if (active) onReady(true);
      } finally {
        clearTimeout(timeout);
      }
    }

    void start();
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [onReady]);

  const details = {
    Channel: Updates.channel ?? "Not configured",
    Runtime: Updates.runtimeVersion ?? "Unknown",
    Source: Updates.isEmbeddedLaunch ? "Embedded" : "Downloaded",
    Created: Updates.createdAt?.toLocaleString() ?? "Unknown",
    "Running update ID": Updates.updateId ?? "Unavailable",
  };
  const flags = { isChecking, isUpdateAvailable, isDownloading, isUpdatePending };
  return (
    <ScrollView
      style={{ backgroundColor: "#13091B" }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, gap: 20 }}
    >
      <ActivityIndicator color="#D5ACFF" size="large" />
      <Text accessibilityLiveRegion="polite" style={{ color: "#FCF8FF", textAlign: "center", fontSize: 21, fontWeight: "700" }}>
        {message}
        {isDownloading && downloadProgress != null && ` ${Math.round(downloadProgress * 100)}%`}
      </Text>
      <View style={{ backgroundColor: "#241D2E", borderRadius: 18, padding: 20, gap: 14, width: "100%", maxWidth: 420, alignSelf: "center" }}>
        {Object.entries(details).map(([name, value]) => (
          <View key={name} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 }}>
            <Text style={{ color: "#D0C4DB" }}>{name}</Text>
            <Text selectable style={{ color: "#FCF8FF", fontWeight: "600", maxWidth: "100%" }}>{value}</Text>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: "#453553" }} />
        {Object.entries(flags).map(([name, value]) => (
          <View key={name} style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap" }}>
            <Text style={{ color: "#D0C4DB" }}>{name}</Text>
            <Text style={{ color: value ? "#D5ACFF" : "#D0C4DB", fontWeight: "700" }}>{String(value)}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
