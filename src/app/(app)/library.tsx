import { useQuery } from "@tanstack/react-query";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ShortsShelf, VideoCard } from "@/components/video-feed";
import { useSession } from "@/context/auth";
import { getSavedVideos, savedVideosKey } from "@/utils/savedVideos";
import { SHORTS_ASPECT_RATIO } from "@/utils/shorts";
import { MaxContentWidth } from "@/styles";

const GOLD = "#f5a100";

export default function LibraryScreen() {
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === "web" && width >= 1024;
  const columns = desktop
    ? Math.min(5, Math.max(2, Math.floor((width - 260) / 300)))
    : 1;
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const {
    data: videos = [],
    isError,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: savedVideosKey(userId),
    queryFn: () => getSavedVideos(userId),
    enabled: Boolean(userId),
  });
  const savedShorts = videos.filter((video) => video.aspect_ratio === SHORTS_ASPECT_RATIO);
  const savedVideos = videos.filter((video) => video.aspect_ratio !== SHORTS_ASPECT_RATIO);

  return (
    <SafeAreaView style={[styles.root, desktop && styles.desktopRoot]}>
      <Text
        accessibilityRole="header"
        style={[styles.title, desktop && styles.desktopTitle]}
      >
        Library
      </Text>
      <Text style={[styles.subtitle, desktop && styles.desktopSubtitle]}>
        Videos saved for later
      </Text>

      {isLoading ? (
        <View accessibilityLabel="Loading saved videos" style={styles.state}>
          <ActivityIndicator color={GOLD} />
        </View>
      ) : isError ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Couldn&apos;t load your library.</Text>
          <Pressable
            accessibilityLabel="Retry loading saved videos"
            accessibilityRole="button"
            onPress={() => void refetch()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={savedVideos}
          key={`saved-videos-${columns}`}
          keyExtractor={(video) => video.id}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
          renderItem={({ item }) => <VideoCard desktop={desktop} item={item} />}
          ListHeaderComponent={
            <>
              {savedShorts.length > 0 && (
                <ShortsShelf desktop={desktop} saved videos={savedShorts} />
              )}
              {savedVideos.length > 0 && (
                <Text
                  accessibilityRole="header"
                  style={[styles.sectionTitle, desktop && styles.desktopSubtitle]}
                >
                  Saved Videos
                </Text>
              )}
            </>
          }
          refreshControl={
            <RefreshControl
              onRefresh={() => void refetch()}
              refreshing={isRefetching}
              tintColor={GOLD}
            />
          }
          contentContainerStyle={
            videos.length
              ? [styles.list, desktop && styles.desktopList]
              : styles.emptyList
          }
          ListEmptyComponent={
            videos.length === 0 ? (
              <View style={styles.state}>
                <Text style={styles.stateTitle}>Nothing saved yet</Text>
                <Text style={styles.stateText}>
                  Tap Save on a video or Short to keep it here.
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    backgroundColor: "#000",
  },
  desktopRoot: { maxWidth: 1920 },
  title: {
    marginHorizontal: 16,
    marginTop: 16,
    color: "#fafafa",
    fontFamily: "Sora_700Bold",
    fontSize: 32,
  },
  desktopTitle: { marginHorizontal: 24, marginTop: 24 },
  subtitle: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 18,
    color: "#a1a1aa",
    fontFamily: "Sora_400Regular",
    fontSize: 14,
  },
  desktopSubtitle: { marginHorizontal: 24 },
  sectionTitle: {
    marginHorizontal: 12,
    marginBottom: 8,
    color: "#fafafa",
    fontFamily: "Sora_700Bold",
    fontSize: 20,
  },
  list: {
    paddingBottom: 20,
  },
  desktopList: { paddingBottom: 32 },
  gridRow: { gap: 20, paddingHorizontal: 24, marginBottom: 28 },
  emptyList: {
    flexGrow: 1,
  },
  state: {
    flex: 1,
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  stateTitle: {
    color: "#fafafa",
    fontFamily: "Sora_600SemiBold",
    fontSize: 16,
    textAlign: "center",
  },
  stateText: {
    marginTop: 8,
    color: "#a1a1aa",
    fontFamily: "Sora_400Regular",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  retryText: {
    color: GOLD,
    fontFamily: "Sora_600SemiBold",
    fontSize: 14,
  },
});
