import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View, Pressable, ScrollView, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import ProfileAvatar from "@/components/profile-avatar";
import { useSession } from "@/context/auth";
import {
  getProfileAvatarColor,
  PROFILE_AVATAR_COLORS,
  type ProfileAvatarColor,
} from "@/utils/profileAvatar";

export default function Profile() {
  const { session, signOut, updateAvatarColor } = useSession();
  const [pending, setPending] = useState<"color" | "signOut" | null>(null);
  const [error, setError] = useState("");
  const avatarColor = session ? getProfileAvatarColor(session.user) : undefined;

  async function handleColorChange(color: ProfileAvatarColor) {
    if (pending || color === avatarColor) return;
    setError("");
    setPending("color");
    try {
      await updateAvatarColor(color);
    } catch {
      setError("Couldn't save your profile color. Try again.");
    } finally {
      setPending(null);
    }
  }

  async function handleSignOut() {
    setError("");
    setPending("signOut");
    try {
      await signOut();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign Out failed");
    } finally {
      setPending(null);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Profile</Text>
        {session ? (
          <>
            <View style={styles.avatarSettings}>
              <ProfileAvatar user={session.user} size={56} />
              <View style={styles.colorSettings}>
                <Text style={styles.colorTitle} nativeID="profile-color-title">Profile picture color</Text>
                <View
                  role="group"
                  aria-labelledby="profile-color-title"
                  aria-busy={pending === "color"}
                  style={styles.swatches}
                >
                  {PROFILE_AVATAR_COLORS.map(({ name, value }) => (
                    <Pressable
                      key={value}
                      accessibilityLabel={name}
                      accessibilityRole="button"
                      accessibilityState={{ selected: value === avatarColor }}
                      aria-pressed={value === avatarColor}
                      disabled={pending !== null}
                      onPress={() => void handleColorChange(value)}
                      style={[styles.colorOption, value === avatarColor && styles.activeColorOption]}
                    >
                      <View style={[styles.swatch, { backgroundColor: value }]}>
                        {value === avatarColor ? <Ionicons name="checkmark" size={19} color="#18181B" /> : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
                {pending === "color" ? (
                  <Text aria-live="polite" style={styles.status}>Saving color…</Text>
                ) : null}
              </View>
            </View>
            <Pressable accessibilityRole="button" onPress={handleSignOut} style={styles.primaryButton} disabled={pending !== null}>
              <Text style={styles.primaryButtonText}>{pending === "signOut" ? "Signing out…" : "Sign Out"}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>Sign in to save videos and manage your library.</Text>
            <Link href="/(auth)/login" asChild>
              <Pressable style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Log In</Text>
              </Pressable>
            </Link>
            <Link href="/(auth)/signup" asChild>
              <Pressable style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Create an Account</Text>
              </Pressable>
            </Link>
          </>
        )}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  content: { flexGrow: 1, width: "100%", maxWidth: 480, alignSelf: "center", justifyContent: "center", padding: 24, gap: 14 },
  title: { color: "#fff", fontSize: 28, fontFamily: "Sora_700Bold", marginBottom: 8 },
  subtitle: { color: "#a1a1aa", fontSize: 15, lineHeight: 22, marginBottom: 8 },
  avatarSettings: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 8 },
  colorSettings: { flex: 1, gap: 6 },
  colorTitle: { color: "#fafafa", fontSize: 15, fontFamily: "Sora_600SemiBold" },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 6, maxWidth: 194 },
  colorOption: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  activeColorOption: { borderColor: "#fafafa" },
  swatch: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  status: { color: "#a1a1aa", fontSize: 13 },
  primaryButton: { minHeight: 48, borderRadius: 10, backgroundColor: "#E8A020", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  primaryButtonText: { color: "#fff", fontSize: 15, fontFamily: "Sora_700Bold" },
  secondaryButton: { minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: "#52525b", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  secondaryButtonText: { color: "#fff", fontSize: 15, fontFamily: "Sora_600SemiBold" },
  error: { color: "#f87171", fontSize: 14, textAlign: "center" },
});
