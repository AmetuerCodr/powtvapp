import { useRouter } from "expo-router";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

export default function VideoAuthPrompt({
  visible,
  onClose,
  message,
}: {
  visible: boolean;
  onClose: () => void;
  message: string;
}) {
  const router = useRouter();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.card}>
          <Text accessibilityRole="header" style={styles.heading}>
            You’re not logged in to POW TV
          </Text>
          <Text style={styles.message}>{message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClose();
              router.push("/(auth)/signup");
            }}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryLabel}>Create an account</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClose();
              router.push("/(auth)/login");
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.link}>Log in</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.secondaryButton}
          >
            <Text style={styles.message}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "80%",
    backgroundColor: "#1b1b1b",
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  heading: { color: "#fff", fontSize: 20, fontWeight: "700" },
  message: { color: "#fff", marginTop: 6 },
  link: { color: "#F5A100", padding: 4 },
  primaryButton: {
    backgroundColor: "#F5A100",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryLabel: { color: "#000", fontWeight: "700" },
  secondaryButton: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
});
