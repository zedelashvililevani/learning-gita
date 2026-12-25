import { Action, useWorkspaceColors } from "@/components/workspace-ui";
import { auth, googleClientId } from "@/lib/auth";

import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";

type Provider = "apple" | "google";

function describeError(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as Error;
    let extra = "";
    try {
      extra = JSON.stringify(error, Object.getOwnPropertyNames(error), 2);
    } catch {
      extra = String(error);
    }
    return `${e.name ?? "Error"}: ${e.message ?? ""}\n${extra}\n${e.stack ?? ""}`;
  }
  return String(error);
}

async function nativeCredential(
  provider: Provider,
  reportError: (error: unknown, message?: string) => void,
) {
  if (provider === "apple") {
    const Crypto = await import("expo-crypto");
    const rawNonce = Crypto.randomUUID();
    const credential = await AppleAuthentication.signInAsync({
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce),
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) return null;
    return {
      provider, idToken: credential.identityToken, nonce: rawNonce,
      firstName: credential.fullName?.givenName, lastName: credential.fullName?.familyName,
    };
  }

  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } =
    await import("@react-native-google-signin/google-signin");
  try {
    GoogleSignin.configure({
      webClientId: googleClientId,
    });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn();
    if (isSuccessResponse(result)) {
      return result.data.idToken ? { provider, idToken: result.data.idToken } : null;
    }
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (
        error.code === statusCodes.IN_PROGRESS ||
        error.code === statusCodes.SIGN_IN_CANCELLED
      )
        return;
    }
    reportError(
      error,
      isErrorWithCode(error) &&
        error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
        ? "Install or update Google Play services to sign in."
        : undefined,
    );
  }
}

export function AuthForm() {
  const colors = useWorkspaceColors();
  const dark = useColorScheme() === "dark";
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [debugLog, setDebugLog] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    if (process.env.EXPO_OS === "ios") {
      AppleAuthentication.isAvailableAsync()
        .then(setAppleAvailable)
        .catch((error) => console.log("[auth] Apple availability", error));
    }
  }, []);

  async function signIn(provider: Provider) {
    const lines: string[] = [];
    const log = (line: string) => {
      lines.push(`[${new Date().toISOString()}] ${line}`);
      setDebugLog(lines.join("\n"));
    };
    function reportError(error: unknown, message?: string) {
      console.log(`[auth] ${provider} sign-in failed`, error && typeof error === "object" && "code" in error ? error.code : "unknown");
      log(`${provider} sign-in FAILED:\n${describeError(error)}`);
      setMessage(message ?? "Sign-in failed. Please try again.");
    }

    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    setDebugLog("");
    try {
      log(`Starting ${provider} sign-in (${process.env.EXPO_OS})`);
      const credential = await nativeCredential(provider, reportError);
      if (credential === undefined) {
        log("Sign-in cancelled, in progress, or failed before a credential was returned.");
        return;
      }
      if (!credential) return reportError("No identity token received.");
      log("Got identity token from provider.");
      if (!await auth.login(credential, log)) setMessage("Sign-in failed. Please try again.");
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ERR_REQUEST_CANCELED"
      )
        return;
      reportError(error);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.buttons} pointerEvents={busy ? "none" : "auto"}>
        {appleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={
              AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
            }
            buttonStyle={
              dark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={5}
            style={styles.apple}
            onPress={() => signIn("apple")}
          />
        )}
        <Action
          label="Sign in with Google"
          onPress={() => signIn("google")}
          disabled={busy}
        />
      </View>
      {busy && (
        <ActivityIndicator
          color={colors.accent}
          accessibilityLabel="Signing in"
        />
      )}
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {message}
        </Text>
      )}
      {!!message && !!debugLog && (
        <ScrollView style={styles.log} nestedScrollEnabled>
          <Text selectable style={styles.logText}>{debugLog}</Text>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  buttons: { width: 200, maxWidth: "100%", gap: 12 },
  apple: { width: "100%", height: 44 },
  log: {
    alignSelf: "stretch",
    maxHeight: 260,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.85)",
  },
  logText: { color: "#9f9", fontFamily: "Courier", fontSize: 11 },
});
