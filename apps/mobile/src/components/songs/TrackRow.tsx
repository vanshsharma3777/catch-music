import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../constants/theme";
import { formatTime, getArtistName, getSongImage, getSongTitle } from "../../lib/songHelpers";
import { songDuration } from "../../lib/songMeta";
import type { Song } from "../../types/song";
import { Cover } from "../ui/Cover";
import { SongMenu } from "../ui/SongMenu";
import { Equalizer } from "./Equalizer";

export const ROW_H = 72;

type Props = {
  song: Song;
  active: boolean;
  playing: boolean;
  onPress: () => void;
  /** Extra button at the far right (e.g. a heart). */
  trailing?: React.ReactNode;
  /** Shows "Remove from this playlist" inside the ⋮ menu. */
  onRemoveFromPlaylist?: () => Promise<void> | void;
};

function TrackRowBase({ song, active, playing, onPress, trailing, onRemoveFromPlaylist }: Props) {
  const dur = songDuration(song);

  return (
    <Pressable
      onPress={onPress}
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
            {getArtistName(song)}
          </Text>
        </View>
      </View>

      {dur > 0 && <Text style={styles.dur}>{formatTime(dur)}</Text>}
      {trailing}
      <SongMenu song={song} onRemoveFromPlaylist={onRemoveFromPlaylist} />
    </Pressable>
  );
}

export const TrackRow = memo(TrackRowBase);

const styles = StyleSheet.create({
  row: {
    height: ROW_H,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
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
  dur: { color: colors.muted, fontSize: 12, fontVariant: ["tabular-nums"] },
});

export default TrackRow;