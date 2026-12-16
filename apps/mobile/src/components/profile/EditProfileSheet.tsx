import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { colors, gold, radius } from "../../constants/theme";
import { setProfileCache, type Profile } from "../../hooks/useProfile";
import { BIO_MAX, NAME_MAX, USERNAME_RE, updateProfile, type ProfileUpdate } from "../../lib/profileApi";
import { Cover } from "../ui/Cover";

type Props = { visible: boolean; profile: Profile; onClose: () => void; onSaved?: () => void };

function Field({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        underlineColorAndroid="transparent"
        style={[styles.input, focused && styles.inputOn, input.multiline && { minHeight: 84, textAlignVertical: "top" }]}
      />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

export function EditProfileSheet({ visible, profile, onClose, onSaved }: Props) {
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [image, setImage] = useState(profile.image);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // every time the sheet opens, start from the latest saved values
  useEffect(() => {
    if (!visible) return;
    setName(profile.name);
    setUsername(profile.username);
    setBio(profile.bio ?? "");
    setImage(profile.image);
    setError(null);
    setSaving(false);
  }, [visible, profile]);

  const submit = async () => {
    const n = name.trim();
    const u = username.trim().toLowerCase();
    const b = bio.trim();
    const img = image.trim();

    if (!n) return setError("Please enter your name.");
    if (u && !USERNAME_RE.test(u)) {
      return setError("Username must be 3-30 characters: letters, numbers and underscores only.");
    }
    if (img && !/^https?:\/\//i.test(img)) {
      return setError("Image link must start with http:// or https://");
    }

    const body: ProfileUpdate = {};
    if (n !== profile.name) body.name = n;
    if (u !== profile.username) body.username = u;
    if (b !== (profile.bio ?? "")) body.bio = b;
    if (img !== profile.image) body.image = img;

    if (Object.keys(body).length === 0) return onClose();

    setSaving(true);
    setError(null);
    try {
      const user = await updateProfile(body);
      setProfileCache(user);
      onSaved?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={styles.backdrop} onPress={saving ? undefined : onClose} />

        <View style={styles.sheet}>
          <View style={styles.grab} />

          <View style={styles.header}>
            <Text style={styles.title}>Edit profile</Text>
            <Pressable onPress={onClose} disabled={saving} hitSlop={12} style={styles.close}>
              <Feather name="x" size={18} color={colors.pri} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 16, paddingBottom: 12 }}
          >
            <View style={styles.previewRow}>
              <Cover uri={image.trim() || undefined} style={styles.preview} iconSize={30} />
              <Text style={styles.previewText}>Paste an image link to change your photo.</Text>
            </View>

            <Field
              label="IMAGE LINK (OPTIONAL)"
              value={image.startsWith("data:") ? "" : image}
              onChangeText={setImage}
              placeholder="https://..."
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Field
              label="FULL NAME"
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              maxLength={NAME_MAX}
            />
            <Field
              label="USERNAME"
              hint="3-30 characters. Letters, numbers and underscores."
              value={username}
              onChangeText={(t) => setUsername(t.toLowerCase())}
              placeholder="username"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={30}
            />
            <Field
              label="BIO (OPTIONAL)"
              hint={`${bio.length}/${BIO_MAX}`}
              value={bio}
              onChangeText={setBio}
              placeholder="Tell people what you like to listen to"
              multiline
              maxLength={BIO_MAX}
            />

            {!!error && (
              <View style={styles.errBox}>
                <Feather name="alert-circle" size={15} color={colors.error} />
                <Text style={styles.errText}>{error}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable onPress={onClose} disabled={saving} style={[styles.btn, styles.cancel]}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={submit} disabled={saving} style={{ flex: 1.4, opacity: saving ? 0.7 : 1 }}>
              <LinearGradient colors={gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
                {saving ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.saveText}>Save changes</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)" },
  sheet: {
    maxHeight: "88%",
    backgroundColor: colors.card,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.borderGlow,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 24,
  },
  grab: {
    alignSelf: "center",
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderLight,
    marginBottom: 14,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  title: { color: colors.pri, fontSize: 22, fontWeight: "900", letterSpacing: -0.6 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  previewRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  preview: { width: 72, height: 72, borderRadius: 36, borderWidth: 1.5, borderColor: colors.borderGlow },
  previewText: { flex: 1, color: colors.sec, fontSize: 12.5, lineHeight: 18 },
  label: { color: colors.muted, fontSize: 10.5, fontWeight: "800", letterSpacing: 1.6 },
  input: {
    color: colors.pri,
    fontSize: 15,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  inputOn: { borderColor: colors.primary },
  hint: { color: colors.muted, fontSize: 11 },
  errBox: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 12,
    borderRadius: radius.sm,
    backgroundColor: "rgba(239,68,68,0.10)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.3)",
  },
  errText: { color: colors.error, fontSize: 12, flex: 1, lineHeight: 17 },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  btn: { height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  cancel: {
    flex: 1,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cancelText: { color: colors.pri, fontSize: 15, fontWeight: "700" },
  saveText: { color: "#000", fontSize: 15, fontWeight: "800", letterSpacing: 0.2 },
});