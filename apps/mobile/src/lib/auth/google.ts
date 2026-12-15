import { GoogleSignin } from "@react-native-google-signin/google-signin";

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices();

  const res = await GoogleSignin.signIn();
  const idToken = res.data?.idToken;

  if (!idToken) {
    throw new Error("No idToken from Google");
  }

  const r = await fetch(
    `${process.env.EXPO_PUBLIC_API_URL}/api/auth/mobile`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );

  const json = await r.json();

  if (!r.ok) {
    throw new Error(json.error || "Sign in failed");
  }

  return { token: json.token, user: json.user };
}