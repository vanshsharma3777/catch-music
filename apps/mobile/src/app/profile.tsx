import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/theme";
import { useAuth } from "../providers/AuthProvider";
import { usePlayer } from "../providers/PlayerProvider";
import { setProfileCache, useProfile } from "../hooks/useProfile";
import { fetchProfileWithStats, type ProfileStats } from "../lib/profileApi";
import { ensureOfflineLoaded, useOfflineSongs } from "../lib/offlineStore";
import { AmbientBackground } from "../components/ui/AmbientBackground";
import { ScreenHeader } from "../components/ui/ScreenHeader";
import { FadeIn } from "../components/ui/FadeIn";
import { ProfileHero } from "../components/profile/ProfileHero";
import { StatsGrid, type StatItem } from "../components/profile/StatsGrid";
import { FavoriteArtists } from "../components/profile/FavoriteArtists";
import { EditProfileSheet } from "../components/profile/EditProfileSheet";

export default function ProfileScreen() {
  const router = useRouter();
  const { status, signOut } = useAuth();
  const { closePlayer } = usePlayer();
  const profile = useProfile();
  const offline = useOfflineSongs();

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const d = await fetchProfileWithStats();
      setProfileCache(d.user);
      setStats(d.stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your profile.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (status !== "signedIn") return;
    void ensureOfflineLoaded();
    void load();
  }, [status, load]);

  const go = useCallback((route: string) => router.push(route as never), [router]);

  const items = useMemo<StatItem[]>(
    () => [
      { key: "liked", icon: "heart", label: "Liked songs", value: stats?.likedSongsCount ?? 0, onPress: () => go("/liked") },
      { key: "created", icon: "list", label: "Playlists", value: stats?.createdPlaylistsCount ?? 0, onPress: () => go("/playlists") },
      { key: "saved", icon: "bookmark", label: "Saved", value: stats?.savedPlaylistsCount ?? 0, onPress: () => go("/saved-playlists") },
      { key: "offline", icon: "arrow-down-circle", label: "Offline", value: offline.length, onPress: () => go("/offline") },
    ],
    [stats, offline.length, go]
  );

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "You can sign back in anytime with Google.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          closePlayer();
          await signOut();
          router.replace("/welcome" as never);
        },
      },
    ]);

  if (status === "signedOut") return <Redirect href={"/welcome" as never} />;

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <ScreenHeader title="Your" highlight="profile" subtitle="Your account and library" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.pad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load("refresh")}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        <FadeIn>
          <ProfileHero profile={profile} onEdit={() => setEditing(true)} />
        </FadeIn>

        {!!error && !loading && (
          <FadeIn delay={80}>
            <Pressable onPress={() => load()} style={styles.errBox}>
              <Ionicons name="cloud-offline-outline" size={18} color={colors.error} />
              <Text style={styles.errText} numberOfLines={2}>
                {error} Tap to retry.
              </Text>
            </Pressable>
          </FadeIn>
        )}

        <FadeIn delay={120}>
          <StatsGrid items={items} loading={loading && !stats} />
        </FadeIn>

        {profile && (
          <FadeIn delay={200}>
            <FavoriteArtists
              artists={profile.favoriteSingers ?? []}
              onChange={() => go("/artists-setup")}
            />
          </FadeIn>
        )}

        <FadeIn delay={280}>
          <Pressable
            onPress={confirmSignOut}
            style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </FadeIn>
      </ScrollView>

      {profile && (
        <EditProfileSheet visible={editing} profile={profile} onClose={() => setEditing(false)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 170, gap: 26 },
  errBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "rgba(239,68,68,0.10)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.3)",
  },
  errText: { color: colors.error, fontSize: 12.5, flex: 1, lineHeight: 18 },
  signOut: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 999,
    backgroundColor: "rgba(239,68,68,0.08)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.25)",
  },
  signOutText: { color: colors.error, fontSize: 15, fontWeight: "800" },
});