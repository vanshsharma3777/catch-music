import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../../constants/theme";
import type { FavoriteArtist } from "../../hooks/useProfile";
import { CoverImage } from "../songs/CoverImage";

type Props = { artists: FavoriteArtist[]; onChange: () => void };

export function FavoriteArtists({ artists, onChange }: Props) {
  const router = useRouter();

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.head}>
        <View style={styles.titleRow}>
          <View style={styles.bar} />
          <Text style={styles.title}>FAVOURITE ARTISTS</Text>
        </View>
        <Pressable onPress={onChange} hitSlop={10}>
          <Text style={styles.change}>Change</Text>
        </Pressable>
      </View>

      {artists.length === 0 ? (
        <Pressable onPress={onChange} style={styles.empty}>
          <Text style={styles.emptyText}>Pick your favourite artists to personalise your feed.</Text>
        </Pressable>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {artists.map((a) => (
            <Pressable
              key={a.id}
              onPress={() =>
                router.push({ pathname: "/artist/[id]", params: { id: a.id } } as never)
              }
              style={({ pressed }) => [styles.chip, pressed && { opacity: 0.85 }]}
            >
              <CoverImage uri={a.image} label={a.name} radius={16} style={styles.avatar} />
              <Text style={styles.name} numberOfLines={1}>
                {a.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  bar: { width: 3, height: 14, borderRadius: 2, backgroundColor: colors.primary },
  title: { color: colors.muted, fontSize: 11, fontWeight: "800", letterSpacing: 2.2 },
  change: { color: colors.accent, fontSize: 13, fontWeight: "800" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 16,
    borderRadius: 999,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: { width: 34, height: 34 },
  name: { color: colors.pri, fontSize: 13, fontWeight: "700", maxWidth: 120 },
  empty: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: { color: colors.sec, fontSize: 13, lineHeight: 19 },
});