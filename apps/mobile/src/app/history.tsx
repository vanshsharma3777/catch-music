import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gold } from "../constants/theme";
import { useAuth } from "../providers/AuthProvider";
import { usePlayer } from "../providers/PlayerProvider";
import { sameSong } from "../lib/songHelpers";
import {
  clearHistory,
  fetchHistory,
  groupByDay,
  removeHistoryItem,
  type HistoryEntry,
} from "../lib/historyApi";
import { AmbientBackground } from "../components/ui/AmbientBackground";
import { ScreenHeader } from "../components/ui/ScreenHeader";
import { GoldButton } from "../components/ui/GoldButton";
import { FadeIn } from "../components/ui/FadeIn";
import { Shimmer } from "../components/ui/Shimmer";
import { HistoryRow } from "../components/history/HistoryRow";

export default function HistoryScreen() {
  const { status } = useAuth();
  const { currentSong, isPlaying, playSong } = usePlayer();

  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: "initial" | "refresh" = "initial") => {
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setItems(await fetchHistory(100));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (status === "signedIn") void load();
  }, [status, load]);

  const songs = useMemo(() => items.map((i) => i.song), [items]);
  const sections = useMemo(() => groupByDay(items), [items]);

  const remove = (entry: HistoryEntry) => {
    setItems((list) => list.filter((i) => String(i.song.id) !== String(entry.song.id)));
    removeHistoryItem(entry.song.id).catch(() => void load());
  };

  const clearAll = () =>
    Alert.alert("Clear history?", "Your whole listening history will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: () => {
          setItems([]);
          clearHistory().catch(() => void load());
        },
      },
    ]);

  if (status === "signedOut") return <Redirect href={"/welcome" as never} />;

  const Top = (
    <View style={{ gap: 16, paddingBottom: 6 }}>
      {items.length > 0 && (
        <FadeIn style={styles.actions}>
          <GoldButton
            label="Play all"
            icon="play"
            onPress={() => songs[0] && playSong(songs[0], songs)}
            style={{ flex: 1 }}
          />
          <GoldButton label="Clear" icon="trash-2" variant="ghost" onPress={clearAll} style={{ flex: 1 }} />
        </FadeIn>
      )}
    </View>
  );

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.pad}>
          {Array.from({ length: 7 }).map((_, i) => (
            <Shimmer key={i} style={{ height: 72, borderRadius: 20, marginBottom: 10 }} />
          ))}
        </View>
      );
    }

    if (error && items.length === 0) {
      return (
        <FadeIn style={styles.center}>
          <View style={[styles.stateIcon, { borderColor: "rgba(239,68,68,0.35)" }]}>
            <Ionicons name="cloud-offline-outline" size={28} color={colors.error} />
          </View>
          <Text style={styles.stateTitle}>Couldn't load history</Text>
          <Text style={styles.stateSub}>{error}</Text>
          <GoldButton label="Try again" icon="refresh-cw" onPress={() => load()} style={{ marginTop: 14 }} />
        </FadeIn>
      );
    }

    if (items.length === 0) {
      return (
        <FadeIn style={styles.center}>
          <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroIcon}>
            <Ionicons name="time" size={32} color="#000" />
          </LinearGradient>
          <Text style={styles.stateTitle}>Nothing here yet</Text>
          <Text style={styles.stateSub}>Songs you play will be listed here, newest first.</Text>
        </FadeIn>
      );
    }

    return (
      <SectionList
        sections={sections}
        keyExtractor={(e) => `${e.song.id}-${e.playedAt}`}
        ListHeaderComponent={Top}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.pad}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        SectionSeparatorComponent={() => <View style={{ height: 6 }} />}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionRow}>
            <View style={styles.bar} />
            <Text style={styles.sectionTitle}>{section.title.toUpperCase()}</Text>
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load("refresh")}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        renderItem={({ item }) => {
          const active = sameSong(item.song, currentSong);
          return (
            <HistoryRow
              entry={item}
              active={active}
              playing={active && isPlaying}
              onPlay={() => playSong(item.song, songs)}
              onRemove={() => remove(item)}
            />
          );
        }}
      />
    );
  };

  return (
    <View style={styles.root}>
      <AmbientBackground />
      <ScreenHeader title="Listening" highlight="history" subtitle="Songs you played recently" />
      <View style={{ flex: 1 }}>{renderBody()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 170 },
  actions: { flexDirection: "row", gap: 10 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20, marginBottom: 10 },
  bar: { width: 3, height: 14, borderRadius: 2, backgroundColor: colors.primary },
  sectionTitle: { color: colors.muted, fontSize: 11, fontWeight: "800", letterSpacing: 2.2 },
  center: { alignItems: "center", paddingTop: 70, paddingHorizontal: 28, gap: 8 },
  heroIcon: {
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