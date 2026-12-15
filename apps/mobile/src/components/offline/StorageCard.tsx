import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gold } from "../../constants/theme";
import { formatBytes } from "../../lib/format";
import { GlowCard } from "../ui/GlowCard";
import { GoldButton } from "../ui/GoldButton";

type Props = {
  count: number;
  bytes: number;
  onPlayAll: () => void;
  onShuffle: () => void;
};

export function StorageCard({ count, bytes, onPlayAll, onShuffle }: Props) {
  return (
    <GlowCard strong corner={28} innerStyle={{ padding: 20, gap: 18 }}>
      <View style={styles.top}>
        <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
          <Ionicons name="arrow-down" size={24} color="#000" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>SAVED ON THIS DEVICE</Text>
          <Text style={styles.big}>
            {count} {count === 1 ? "song" : "songs"}
          </Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{formatBytes(bytes)}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <GoldButton label="Play all" icon="play" onPress={onPlayAll} style={{ flex: 1 }} />
        <GoldButton label="Shuffle" icon="shuffle" variant="ghost" onPress={onShuffle} style={{ flex: 1 }} />
      </View>
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 14 },
  icon: { width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  kicker: { color: colors.muted, fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  big: { color: colors.pri, fontSize: 24, fontWeight: "900", letterSpacing: -0.6, marginTop: 2 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.glowGold,
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  pillText: { color: colors.accent, fontSize: 12, fontWeight: "800" },
  actions: { flexDirection: "row", gap: 10 },
});