import { useCallback, useEffect } from "react";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gold } from "../../constants/theme";
import { ensureOfflineLoaded, toggleOffline, useOfflineBytes, useOfflineSongs } from "../../lib/offlineStore";
import { shuffle } from "../../lib/songHelpers";
import { usePlayer } from "../../providers/PlayerProvider";
import { AppHeader } from "../../components/nav/AppHeader";
import { AmbientBackground } from "../../components/ui/AmbientBackground";
import { GoldButton } from "../../components/ui/GoldButton";
import { FadeIn } from "../../components/ui/FadeIn";
import { OfflineRow } from "../../components/offline/OfflineRow";
import { StorageCard } from "../../components/offline/StorageCard";
import { sameSong } from "../../lib/songHelpers";
import type { Song } from "../../types/song";

export default function OfflineTab() {
  const router = useRouter();
  const songs = useOfflineSongs();
  const bytes = useOfflineBytes();
  const { currentSong, isPlaying, playSong } = usePlayer();

  useEffect(() => {
    void ensureOfflineLoaded();
  }, []);

  const playAll = useCallback(() => {
    if (songs[0]) playSong(songs[0], songs);
  }, [songs, playSong]);

  const shuffleAll = useCallback(() => {
    if (!songs.length) return;
    const mixed = shuffle(songs);
    playSong(mixed[0]!, mixed);
  }, [songs, playSong]);

  const remove = (song: Song) => {
    toggleOffline(song).catch(() => {});
  };

  const Header = (
    <View style={{ gap: 22, paddingBottom: 18 }}>
      <FadeIn style={{ gap: 4 }}>
        <Text style={styles.kicker}>YOUR DOWNLOADS</Text>
        <Text style={styles.h1}>
          No signal. <Text style={{ color: colors.accent }}>Still vibing.</Text>
        </Text>
      </FadeIn>
      {songs.length > 0 && (
        <FadeIn delay={120}>
          <StorageCard count={songs.length} bytes={bytes} onPlayAll={playAll} onShuffle={shuffleAll} />
        </FadeIn>
      )}
    </View>
  );

  const Empty = (
    <FadeIn style={styles.empty}>
      <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIcon}>
        <Ionicons name={Platform.OS === "web" ? "phone-portrait-outline" : "arrow-down"} size={32} color="#000" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>
        {Platform.OS === "web" ? "Downloads need the app" : "Nothing downloaded yet"}
      </Text>
      <Text style={styles.emptyText}>
        {Platform.OS === "web"
          ? "Offline saving works only on your phone."
          : "Tap the ⋮ menu on any song and choose “Save offline”. It will live here."}
      </Text>
      {Platform.OS !== "web" && (
        <GoldButton label="Find music" icon="search" onPress={() => router.push("/search" as never)} />
      )}
    </FadeIn>
  );

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <AppHeader />
      <FlatList
        data={songs}
        keyExtractor={(s) => String(s.id)}
        ListHeaderComponent={Header}
        ListEmptyComponent={Empty}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const active = sameSong(item, currentSong);
          return (
            <OfflineRow
              song={item}
              active={active}
              playing={active && isPlaying}
              onPlay={() => playSong(item, songs)}
              onRemove={() => remove(item)}
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 170 },
  kicker: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 2.5 },
  h1: { color: colors.pri, fontSize: 32, fontWeight: "900", letterSpacing: -1, lineHeight: 38 },
  empty: { alignItems: "center", gap: 12, paddingTop: 50, paddingHorizontal: 10 },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  emptyTitle: { color: colors.pri, fontSize: 22, fontWeight: "900", letterSpacing: -0.5, marginTop: 8 },
  emptyText: { color: colors.sec, fontSize: 14, lineHeight: 21, textAlign: "center", maxWidth: 290, marginBottom: 8 },
});