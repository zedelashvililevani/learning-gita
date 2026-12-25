import { useNotificationNavigation } from "@/hooks/use-notification-navigation";
import { auth } from "@/lib/auth";
import { logPushTokens } from "@/lib/register-push";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Button, Text, View, useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { StartupUpdates } from "@/components/startup-updates";
import { useWorkspaceColors } from "@/components/workspace-ui";
import { GlossaryProvider } from "@/hooks/use-glossary";
import { useSession } from "@/hooks/use-session";

SplashScreen.preventAutoHideAsync();
// test-1

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);
  const [ready, setReady] = useState(false);

  if (!splashDone)
    return <AnimatedSplashOverlay onFinish={() => setSplashDone(true)} />;
  if (!ready) return <StartupUpdates onReady={setReady} />;
  return <Application />;
}

function Application() {
  const { session, failed, retry } = useSession();
  const accountId = session?.user.id;
  useNotificationNavigation(accountId);

  useEffect(() => {
    if (!accountId) return;
    void logPushTokens().catch((error) =>
      console.warn("Push registration failed:", error),
    );
  }, [accountId]);

  const colorScheme = useColorScheme();
  const colors = useWorkspaceColors();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      {failed && (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: colors.background,
          }}
        >
          <Text style={{ color: colors.ink }}>
            Could not load your profile.
          </Text>
          <Button title="Retry" onPress={retry} />
          <Button title="Sign out" onPress={() => auth.signOut()} />
        </View>
      )}
      {session !== undefined && (
        <GlossaryProvider
          key={session?.user.id ?? "guest"}
          profileId={session?.user.id}
        >
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: colors.background },
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.ink,
            }}
          >
            <Stack.Protected guard={!!session}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="friends"
                options={{ title: "Friends", headerBackTitle: "Profile" }}
              />
              <Stack.Screen
                name="notifications"
                options={{ title: "Notifications" }}
              />
              <Stack.Screen name="users/[id]" options={{ title: "Profile" }} />
              <Stack.Screen
                name="add-entry"
                options={{ title: "New entry", headerBackVisible: false }}
              />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="sign-in" options={{ title: "Sign in" }} />
            </Stack.Protected>
            <Stack.Screen
              name="entry/[id]"
              options={{ title: "Shared entry", headerShown: false }}
            />
          </Stack>
        </GlossaryProvider>
      )}
    </ThemeProvider>
  );
}
