import { memo } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/theme";
import { getArtistName, getSongImage, getSongTitle } from "../../lib/songHelpers";
import { getOfflineSize } from "../../lib/offlineStore";
import { formatBytes } from "../../lib/format";
import type { Song } from "../../types/song";
import { Cover } from "../ui/Cover";
import { Equalizer } from "../songs/Equalizer";

type Props = {
  song: Song;
  active: boolean;
  playing: boolean;
  onPlay: () => void;
  onRemove: () => void;
};

function OfflineRowBase({ song, active, playing, onPlay, onRemove }: Props) {
  const confirmRemove = () =>
    Alert.alert("Remove download?", `"${getSongTitle(song)}" will be deleted from this device.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: onRemove },
    ]);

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
            {getArtistName(song)} · {formatBytes(getOfflineSize(song.id))}
          </Text>
        </View>
      </View>

      <Pressable onPress={confirmRemove} hitSlop={10} style={styles.trash}>
        <Ionicons name="trash-outline" size={18} color={colors.muted} />
      </Pressable>
    </Pressable>
  );
}

export const OfflineRow = memo(OfflineRowBase);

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
  trash: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});