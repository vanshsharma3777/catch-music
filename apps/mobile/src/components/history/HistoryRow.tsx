import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/theme";
import { getArtistName, getSongImage, getSongTitle } from "../../lib/songHelpers";
import { formatClock, type HistoryEntry } from "../../lib/historyApi";
import { Cover } from "../ui/Cover";
import { SongMenu } from "../ui/SongMenu";
import { Equalizer } from "../songs/Equalizer";

type Props = {
  entry: HistoryEntry;
  active: boolean;
  playing: boolean;
  onPlay: () => void;
  onRemove: () => void;
};

function HistoryRowBase({ entry, active, playing, onPlay, onRemove }: Props) {
  const { song, playedAt } = entry;

  return (
    <Pressable
      onPress={onPlay}
      style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.85 }]}
    >
      <Cover uri={getSongImage(song, "thumb")} style={styles.cover} iconSize={20} />

      <View style={styles.meta}>
        <Text style={[styles.title, active && { color: colors.accent }]} numberOfLines={1}>
          {getSongTitle(song)}
        </Text>
        <View style={styles.subRow}>
          {active && <Equalizer playing={playing} height={10} />}
          <Text style={styles.sub} numberOfLines={1}>
            {getArtistName(song)} · {formatClock(playedAt)}
          </Text>
        </View>
      </View>

      <SongMenu song={song} />

      <Pressable onPress={onRemove} hitSlop={10} style={styles.remove}>
        <Ionicons name="close" size={18} color={colors.muted} />
      </Pressable>
    </Pressable>
  );
}

export const HistoryRow = memo(HistoryRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 20,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowActive: { borderColor: colors.borderGlow, backgroundColor: colors.glowGold },
  cover: { width: 52, height: 52, borderRadius: 14 },
  meta: { flex: 1, minWidth: 0, gap: 4 },
  title: { color: colors.pri, fontSize: 14.5, fontWeight: "800" },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sub: { color: colors.muted, fontSize: 12, flexShrink: 1 },
  remove: { width: 30, height: 34, alignItems: "center", justifyContent: "center" },
});