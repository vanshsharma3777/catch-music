import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../constants/theme";

type Props = {
  title: string;
  highlight?: string;
  subtitle?: string;
  right?: React.ReactNode;
};

export function ScreenHeader({ title, highlight, subtitle, right }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/home" as never);
  };

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 12 }]}>
      <Pressable onPress={goBack} hitSlop={12} style={styles.back}>
        <Feather name="arrow-left" size={18} color={colors.pri} />
      </Pressable>

      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
          {highlight ? <Text style={{ color: colors.accent }}> {highlight}</Text> : null}
        </Text>
        {!!subtitle && (
          <Text style={styles.sub} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  copy: { flex: 1, minWidth: 0 },
  title: { color: colors.pri, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 1 },
});

export default ScreenHeader;