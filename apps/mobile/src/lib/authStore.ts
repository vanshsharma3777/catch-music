import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const KEY = "catchmusic_auth_token";

let token: string | null = null;
let hydrated = false;
let unauthorizedHandler: (() => void) | null = null;

/** Sync read used by api.ts (call hydrateToken once at startup first). */
export const getToken = (): string | null => token;

export async function hydrateToken(): Promise<string | null> {
  if (hydrated) return token;
  try {
    token =
      Platform.OS === "web"
        ? await AsyncStorage.getItem(KEY)
        : await SecureStore.getItemAsync(KEY);
  } catch {
    token = null;
  }
  hydrated = true;
  return token;
}

export async function setToken(next: string | null): Promise<void> {
  token = next;
  hydrated = true;
  try {
    if (Platform.OS === "web") {
      if (next) await AsyncStorage.setItem(KEY, next);
      else await AsyncStorage.removeItem(KEY);
    } else if (next) {
      await SecureStore.setItemAsync(KEY, next);
    } else {
      await SecureStore.deleteItemAsync(KEY);
    }
  } catch {
    // storage unavailable: the in-memory token still works for this session
  }
}

/** AuthProvider registers here so any 401 from the API logs the user out. */
export function onUnauthorized(fn: () => void) {
  unauthorizedHandler = fn;
  return () => {
    if (unauthorizedHandler === fn) unauthorizedHandler = null;
  };
}

export const notifyUnauthorized = () => unauthorizedHandler?.();