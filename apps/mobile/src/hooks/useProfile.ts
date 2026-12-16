import { useEffect, useSyncExternalStore } from "react";
import { api } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";

export type FavoriteArtist = {
  id: string;
  name: string;
  image?: string;
  genre?: string;
};

export type Profile = {
  id: string;
  name: string;
  username: string;
  email: string;
  image: string;
  bio?: string;
  createdAt?: string;
  favoriteSingers?: FavoriteArtist[];
};

let current: Profile | null = null;
let inflight: Promise<void> | null = null;
const subs = new Set<() => void>();

const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};
const getSnapshot = () => current;

/** Update the shared profile (header avatar, drawer, home greeting all react). */
export function setProfileCache(next: Profile | null) {
  current = next;
  subs.forEach((fn) => fn());
}

function loadOnce() {
  inflight ??= api<{ user: Profile }>("/api/user/profile")
    .then((d) => setProfileCache(d.user))
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useProfile() {
  const { status } = useAuth();
  const profile = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (status !== "signedIn") {
      if (current) setProfileCache(null);
      return;
    }
    if (!current) void loadOnce();
  }, [status]);

  return profile;
}