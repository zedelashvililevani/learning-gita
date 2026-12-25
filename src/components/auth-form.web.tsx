import { auth, googleClientId } from "@/lib/auth";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { Action, useWorkspaceColors } from "./workspace-ui";

declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize(options: {
            client_id: string;
            callback: (result: { credential: string }) => void;
          }): void;
          renderButton(
            element: HTMLElement,
            options: { theme: string; size: string },
          ): void;
        };
      };
    };
    AppleID: {
      auth: {
        init(options: Record<string, unknown>): void;
        signIn(): Promise<{
          authorization: { id_token: string };
          user?: { name?: { firstName?: string; lastName?: string } };
        }>;
      };
    };
  }
}

const appleId = process.env.EXPO_PUBLIC_APPLE_SERVICE_ID;

export function AuthForm() {
  const colors = useWorkspaceColors();
  const google = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  const [appleReady, setAppleReady] = useState(false);
  const pending = useRef(false);

  async function login(input: Parameters<typeof auth.login>[0]) {
    if (pending.current) return;
    pending.current = true;
    setMessage("Signing in…");
    try {
      if (!(await auth.login(input))) setMessage("Sign-in failed. Try again.");
    } catch {
      // console.log('[auth] Session request unavailable');
      setMessage("Could not reach the sign-in service.");
    } finally {
      pending.current = false;
    }
  }

  useEffect(() => {
    const scripts: HTMLScriptElement[] = [];
    function load(src: string, ready: () => void) {
      const script = document.createElement("script");
      script.src = src;
      script.onload = ready;
      script.onerror = () => setMessage("Could not load a sign-in provider.");
      scripts.push(script);
      document.head.appendChild(script);
    }
    load("https://accounts.google.com/gsi/client", () => {
      if (!google.current) return;
      const id = window.google.accounts.id;
      id.initialize({
        client_id: googleClientId,
        callback: (r) =>
          void login({ provider: "google", idToken: r.credential }),
      });
      id.renderButton(google.current, { theme: "outline", size: "large" });
    });
    if (appleId)
      load(
        "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js",
        () => setAppleReady(true),
      );
    return () => scripts.forEach((script) => script.remove());
  }, []);

  async function apple() {
    try {
      const nonce = crypto.randomUUID();
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(nonce),
      );
      window.AppleID.auth.init({
        clientId: appleId,
        scope: "name email",
        redirectURI: location.origin + "/sign-in",
        usePopup: true,
        nonce: Array.from(new Uint8Array(hash), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join(""),
      });
      const result = await window.AppleID.auth.signIn();
      await login({
        provider: "apple",
        idToken: result.authorization.id_token,
        nonce,
        ...result.user?.name,
      });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "error" in error &&
        error.error === "popup_closed_by_user"
      )
        return;
      // console.log("[auth] Apple sign-in failed");
      setMessage("Apple sign-in failed. Try again.");
    }
  }

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
      }}
    >
      <div ref={google} />
      {appleReady && <Action label="Sign in with Apple" onPress={apple} />}
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.ink }}>
          {message}
        </Text>
      )}
    </View>
  );
}
