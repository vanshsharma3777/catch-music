import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/theme";
import { Shimmer } from "../ui/Shimmer";

type IconName = keyof typeof Ionicons.glyphMap;

export type StatItem = {
  key: string;
  icon: IconName;
  label: string;
  value: number;
  onPress: () => void;
};

function Tile({ item, loading }: { item: StatItem; loading: boolean }) {
  return (
    <Pressable
      onPress={item.onPress}
      style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
    >
      <View style={styles.icon}>
        <Ionicons name={item.icon} size={20} color={colors.accent} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {loading ? (
          <Shimmer style={{ width: 34, height: 22, borderRadius: 6 }} />
        ) : (
          <Text style={styles.value}>{item.value}</Text>
        )}
        <Text style={styles.label} numberOfLines={1}>
          {item.label}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={14} color={colors.muted} />
    </Pressable>
  );
}

export function StatsGrid({ items, loading }: { items: StatItem[]; loading: boolean }) {
  return (
    <View style={styles.grid}>
      {items.map((it) => (
        <View key={it.key} style={styles.cell}>
          <Tile item={it} loading={loading} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cell: { width: "47.8%", flexGrow: 1 },
  tile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glowGold,
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  value: { color: colors.pri, fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  label: {
    color: colors.muted,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    marginTop: 1,
  },
});