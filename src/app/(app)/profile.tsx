import React from "react";
import { useState } from "react";
import { Text, View, Pressable, StyleSheet } from "react-native";
import { Link } from "expo-router";
import { useSession } from "@/context/auth";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Profile() {
  const { session, signOut } = useSession();
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSignOut() {
    setError("");
    setStatus("submitting");
    try {
      await signOut();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign Out failed");
      setStatus("error");
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Profile</Text>
        {session ? (
          <Pressable onPress={handleSignOut} style={styles.primaryButton} disabled={status === "submitting"}>
            <Text style={styles.primaryButtonText}>{status === "submitting" ? "Signing out…" : "Sign Out"}</Text>
          </Pressable>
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
        {status === "error" ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  content: { flex: 1, width: "100%", maxWidth: 480, alignSelf: "center", justifyContent: "center", padding: 24, gap: 14 },
  title: { color: "#fff", fontSize: 28, fontFamily: "Sora_700Bold", marginBottom: 8 },
  subtitle: { color: "#a1a1aa", fontSize: 15, lineHeight: 22, marginBottom: 8 },
  primaryButton: { minHeight: 48, borderRadius: 10, backgroundColor: "#E8A020", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  primaryButtonText: { color: "#fff", fontSize: 15, fontFamily: "Sora_700Bold" },
  secondaryButton: { minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: "#52525b", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  secondaryButtonText: { color: "#fff", fontSize: 15, fontFamily: "Sora_600SemiBold" },
  error: { color: "#f87171", fontSize: 14, textAlign: "center" },
});
