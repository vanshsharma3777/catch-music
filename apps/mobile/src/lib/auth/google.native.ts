
import { GoogleSignin } from "@react-native-google-signin/google-signin";

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  offlineAccess: false,
});

export async function signInWithGoogle() {
  await GoogleSignin.hasPlayServices({
    showPlayServicesUpdateDialog: true,
  });

  const response = await GoogleSignin.signIn();

  console.log("Google sign-in response:", {
    type: response.type,
    hasData: Boolean(response.data),
    hasIdToken: Boolean(response.data?.idToken),
  });

  if (response.type !== "success") {
    throw new Error("Google Sign-In was cancelled");
  }

  const idToken = response.data?.idToken;

  if (!idToken) {
    throw new Error(
      "Google ID token missing. Check your Web Client ID configuration."
    );
  }

  return authenticateWithBackend(idToken);
}

async function authenticateWithBackend(idToken: string) {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error("EXPO_PUBLIC_API_URL is missing");
  }

  const response = await fetch(
    `${apiUrl}/api/auth/mobile`,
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
