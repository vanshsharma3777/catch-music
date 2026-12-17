import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gold } from "../constants/theme";
import { useAuth } from "../providers/AuthProvider";
import { usePlayer } from "../providers/PlayerProvider";
import { likedLibrary, useLikedLibrary } from "../lib/likedLibrary";
import { getArtistName, getSongTitle, sameSong, shuffle } from "../lib/songHelpers";
import type { Song } from "../types/song";
import { AmbientBackground } from "../components/ui/AmbientBackground";
import { ScreenHeader } from "../components/ui/ScreenHeader";
import { GlowCard } from "../components/ui/GlowCard";
import { GoldButton } from "../components/ui/GoldButton";
import { ListFilter } from "../components/ui/ListFilter";
import { FadeIn } from "../components/ui/FadeIn";
import { Shimmer } from "../components/ui/Shimmer";
import { TrackRow } from "../components/songs/TrackRow";
import { LikeButton } from "../components/songs/LikeButton";

export default function LikedScreen() {
  const { status } = useAuth();
  const { currentSong, isPlaying, playSong } = usePlayer();
  const lib = useLikedLibrary();

  const [query, setQuery] = useState("");
  const [pulling, setPulling] = useState(false);

  // Saved copy first (instant), fresh data right after (silent).
  useEffect(() => {
    if (status !== "signedIn") return;
    void likedLibrary.hydrate().then(() => likedLibrary.refresh());
  }, [status]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lib.songs;
    return lib.songs.filter((s) => `${getSongTitle(s)} ${getArtistName(s)}`.toLowerCase().includes(q));
  }, [lib.songs, query]);

  const onPull = useCallback(async () => {
    setPulling(true);
    await likedLibrary.refresh();
    setPulling(false);
  }, []);

  const playAll = () => filtered[0] && playSong(filtered[0], filtered);
  const shuffleAll = () => {
    if (!filtered.length) return;
    const mixed = shuffle(filtered);
    playSong(mixed[0]!, mixed);
  };

  const renderItem = useCallback(
    ({ item }: { item: Song }) => {
      const active = sameSong(item, currentSong);
      return (
        <TrackRow
          song={item}
          active={active}
          playing={active && isPlaying}
          onPress={() => playSong(item, filtered)}
          trailing={<LikeButton song={item} size={20} style={styles.heart} />}
        />
      );
    },
    [currentSong, isPlaying, playSong, filtered]
  );

  if (status === "signedOut") return <Redirect href={"/welcome" as never} />;

  const loading = !lib.ready && !lib.error;
  const blockingError = !lib.ready && !!lib.error;

  const Top = (
    <View style={{ gap: 14, paddingBottom: 16 }}>
      <FadeIn>
        <GlowCard strong corner={28} innerStyle={{ padding: 20, gap: 18 }}>
          <View style={styles.hero}>
            <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroIcon}>
              <Ionicons name="heart" size={26} color="#000" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>YOUR COLLECTION</Text>
              <Text style={styles.big}>
                {lib.total} {lib.total === 1 ? "song" : "songs"}
              </Text>
            </View>
          </View>
          <View style={styles.actions}>
            <GoldButton label="Play all" icon="play" onPress={playAll} style={{ flex: 1 }} />
            <GoldButton label="Shuffle" icon="shuffle" variant="ghost" onPress={shuffleAll} style={{ flex: 1 }} />
          </View>
        </GlowCard>
      </FadeIn>
      <ListFilter value={query} onChangeText={setQuery} placeholder="Search your liked songs" />
    </View>
  );

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.pad}>
          <Shimmer style={{ height: 150, borderRadius: 28, marginBottom: 16 }} />
          {Array.from({ length: 6 }).map((_, i) => (
            <Shimmer key={i} style={{ height: 72, borderRadius: 20, marginBottom: 10 }} />
          ))}
        </View>
      );
    }

    if (blockingError) {
      return (
        <FadeIn style={styles.center}>
          <View style={[styles.stateIcon, { borderColor: "rgba(239,68,68,0.35)" }]}>
            <Ionicons name="cloud-offline-outline" size={28} color={colors.error} />
          </View>
          <Text style={styles.stateTitle}>Couldn't load liked songs</Text>
          <Text style={styles.stateSub}>{lib.error}</Text>
          <GoldButton label="Try again" icon="refresh-cw" onPress={() => likedLibrary.refresh()} style={{ marginTop: 14 }} />
        </FadeIn>
      );
    }

    return (
      <FlatList
        data={filtered}
        keyExtractor={(s) => String(s.id)}
        renderItem={renderItem}
        ListHeaderComponent={lib.songs.length > 0 ? Top : undefined}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        maxToRenderPerBatch={10}
        windowSize={9}
        removeClippedSubviews
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (!query.trim()) void likedLibrary.loadMore();
        }}
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListFooterComponent={
          lib.loadingMore ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : undefined
        }
        ListEmptyComponent={
          lib.songs.length === 0 ? (
            <FadeIn style={styles.center}>
              <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyHero}>
                <Ionicons name="heart-outline" size={34} color="#000" />
              </LinearGradient>
              <Text style={styles.stateTitle}>No liked songs yet</Text>
              <Text style={styles.stateSub}>Tap the heart on any song and it will show up here instantly.</Text>
            </FadeIn>
          ) : (
            <View style={styles.center}>
              <Text style={styles.stateTitle}>No matches</Text>
              <Text style={styles.stateSub}>Nothing in your liked songs matches "{query.trim()}".</Text>
            </View>
          )
        }
      />
    );
  };

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <ScreenHeader title="Liked" highlight="songs" subtitle="Everything you love, in one place" />
      <View style={{ flex: 1 }}>{renderBody()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 170 },
  hero: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  kicker: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  big: { color: colors.pri, fontSize: 26, fontWeight: "900", letterSpacing: -0.7, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10 },
  heart: { width: 32, height: 36 },
  center: { alignItems: "center", paddingTop: 50, paddingHorizontal: 28, gap: 8 },
  emptyHero: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  stateIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderGlow,
    marginBottom: 8,
  },
  stateTitle: { color: colors.pri, fontSize: 20, fontWeight: "900", letterSpacing: -0.5, textAlign: "center" },
  stateSub: { color: colors.sec, fontSize: 14, lineHeight: 21, textAlign: "center", maxWidth: 280 },
});