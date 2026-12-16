import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../../constants/theme";
import type { Profile } from "../../hooks/useProfile";
import { Avatar } from "../nav/ProfileDrawer";
import { GlowCard } from "../ui/GlowCard";
import { GoldButton } from "../ui/GoldButton";
import { Shimmer } from "../ui/Shimmer";
import { memberSince } from "../../lib/profileApi";

type Props = {
  profile: Profile | null;
  onEdit: () => void;
};

export function ProfileHero({ profile, onEdit }: Props) {
  if (!profile) {
    return (
      <GlowCard strong corner={30} innerStyle={{ alignItems: "center", gap: 14, padding: 26 }}>
        <Shimmer style={{ width: 112, height: 112, borderRadius: 56 }} />
        <Shimmer style={{ width: 180, height: 22 }} />
        <Shimmer style={{ width: 120, height: 14 }} />
      </GlowCard>
    );
  }

  const since = memberSince(profile.createdAt);

  return (
    <GlowCard strong corner={30} innerStyle={{ alignItems: "center", gap: 6, padding: 26 }}>
      <View style={styles.avatarWrap}>
        <View style={styles.halo} pointerEvents="none" />
        <Avatar profile={profile} size={112} />
      </View>

      <Text style={styles.name} numberOfLines={1}>
        {profile.name || "Music Lover"}
      </Text>

      {profile.username ? (
        <Text style={styles.username}>@{profile.username}</Text>
      ) : (
        <Pressable onPress={onEdit} hitSlop={8}>
          <Text style={styles.setUsername}>Set a username</Text>
        </Pressable>
      )}

      {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

      <View style={styles.metaRow}>
        <Feather name="mail" size={12} color={colors.muted} />
        <Text style={styles.meta} numberOfLines={1}>
          {profile.email}
        </Text>
      </View>
      {!!since && (
        <View style={styles.metaRow}>
          <Feather name="calendar" size={12} color={colors.muted} />
          <Text style={styles.meta}>Joined {since}</Text>
        </View>
      )}

      <View style={{ marginTop: 16, alignSelf: "stretch" }}>
        <GoldButton label="Edit profile" icon="edit-2" onPress={onEdit} />
      </View>
    </GlowCard>
  );
}

const styles = StyleSheet.create({
  avatarWrap: { alignItems: "center", justifyContent: "center", marginBottom: 10 },
  halo: {
    position: "absolute",
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: colors.primary,
    opacity: 0.18,
    shadowColor: colors.primary,
    shadowOpacity: 1,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
  },
  name: { color: colors.pri, fontSize: 28, fontWeight: "900", letterSpacing: -0.8, textAlign: "center" },
  username: { color: colors.accent, fontSize: 14, fontWeight: "700" },
  setUsername: { color: colors.muted, fontSize: 14, fontWeight: "600" },
  bio: {
    color: colors.sec,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 8,
    maxWidth: 300,
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  meta: { color: colors.muted, fontSize: 12, flexShrink: 1 },
});