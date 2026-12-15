
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";

WebBrowser.maybeCompleteAuthSession();

export async function signInWithGoogle(idToken: string) {

  console.log("Google ID token exists:", Boolean(idToken));
console.log("API URL:", process.env.EXPO_PUBLIC_API_URL);
  console.log("from google.web.ts")
  if (!idToken) {
    throw new Error("Google ID token is missing");
  } 

  const response = await fetch(
    `${process.env.EXPO_PUBLIC_API_URL}/api/auth/mobile`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ idToken }),
    }
  );

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json.error || "Sign in failed");
  }

  return {
    token: json.token,
    user: json.user,
  };
}

export { Google, makeRedirectUri };
