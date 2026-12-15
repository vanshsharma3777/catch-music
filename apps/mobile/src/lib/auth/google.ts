import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { AuthCancelled } from "./errors";

let configured = false;

function configure() {
  if (configured) return;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new Error("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is missing in apps/mobile/.env");
  }
  GoogleSignin.configure({
    webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    scopes: ["profile", "email"],
  });
  configured = true;
}

/** Opens the Google account chooser and returns a Google ID token. */
export async function getGoogleIdToken(): Promise<string> {
  configure();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();

    if (!isSuccessResponse(response)) throw new AuthCancelled();

    const idToken = response.data.idToken;
    if (!idToken) throw new Error("Google did not return an ID token. Check your Web Client ID.");
    return idToken;
  } catch (e) {
    if (e instanceof AuthCancelled) throw e;
    if (isErrorWithCode(e)) {
      switch (e.code) {
        case statusCodes.SIGN_IN_CANCELLED:
        case statusCodes.IN_PROGRESS:
          throw new AuthCancelled();
        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          throw new Error("Google Play Services is missing or outdated on this device.");
        default:
          throw new Error(
            `Google sign-in failed (${e.code}). If you see DEVELOPER_ERROR, the Android SHA-1 or package name is not registered in Google Cloud.`
          );
      }
    }
    throw e instanceof Error ? e : new Error("Google sign-in failed.");
  }
}

export async function googleSignOut(): Promise<void> {
  try {
    configure();
    await GoogleSignin.signOut();
  } catch {
  }
}