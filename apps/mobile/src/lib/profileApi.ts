import { api } from "./api";
import type { Profile } from "../hooks/useProfile";

export type ProfileStats = {
  likedSongsCount: number;
  createdPlaylistsCount: number;
  savedPlaylistsCount: number;
  offlineSongsCount: number;
};

export type ProfileUpdate = Partial<Pick<Profile, "name" | "username" | "image" | "bio">>;

export const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
export const BIO_MAX = 160;
export const NAME_MAX = 100;

export function fetchProfileWithStats() {
  return api<{ user: Profile; stats: ProfileStats }>("/api/user/profile");
}

export async function updateProfile(body: ProfileUpdate): Promise<Profile> {
  const d = await api<{ user: Profile }>("/api/user/profile", {
    method: "PUT",
    body: JSON.stringify(body),
  });
  return d.user;
}

export function memberSince(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}