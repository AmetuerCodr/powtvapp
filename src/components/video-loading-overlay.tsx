import { Image } from "expo-image";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function VideoLoadingOverlay({
  contentFit = "contain",
  playbackId,
  showSpinner,
}: {
  contentFit?: "contain" | "cover";
  playbackId?: string;
  showSpinner: boolean;
}) {
  return (
    <View pointerEvents="none" style={styles.overlay}>
      {playbackId ? (
        <Image
          accessible={false}
          contentFit={contentFit}
          source={{ uri: `https://image.mux.com/${playbackId}/thumbnail.webp` }}
          style={styles.poster}
        />
      ) : null}
      {showSpinner ? (
        <View style={styles.shade}>
          <ActivityIndicator
            accessibilityLabel="Loading video"
            accessibilityRole="progressbar"
            color="#FFFFFF"
            size="large"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: StyleSheet.absoluteFillObject,
  poster: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000000",
  },
  shade: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
  },
});
