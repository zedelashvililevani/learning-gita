import { useEffect } from "react";
import { useNotificationNavigation } from "@/hooks/use-notification-navigation";
import { logPushTokens } from "@/lib/register-push";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { useWorkspaceColors } from "@/components/workspace-ui";
import { useSession } from "@/hooks/use-session";
import { GlossaryProvider } from "@/hooks/use-glossary";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const session = useSession();
  const accountId = session?.user.id;
  useNotificationNavigation(accountId);
  useEffect(() => {
    if (!accountId) return;
    void logPushTokens().catch(error => console.warn("Push registration failed:", error));
  }, [accountId]);

  const colorScheme = useColorScheme();
  const colors = useWorkspaceColors();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      {session !== undefined && <GlossaryProvider key={session?.user.id ?? "guest"} profileId={session?.user.id}>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.ink,
          }}
        >
          <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="friends" options={{ title: "Friends", headerBackTitle: "Profile" }} />
          <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
          <Stack.Screen name="users/[id]" options={{ title: "Profile" }} />
          <Stack.Screen
            name="add-entry"
            options={{ title: "New entry", headerBackVisible: false }}
          />
          </Stack.Protected>
          <Stack.Protected guard={!session}>
            <Stack.Screen name="sign-in" options={{ title: "Sign in" }} />
            <Stack.Screen name="register" options={{ title: "Create account" }} />
          </Stack.Protected>
        </Stack>
      </GlossaryProvider>}
    </ThemeProvider>
  );
}
