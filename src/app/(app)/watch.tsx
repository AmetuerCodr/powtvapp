import VideoInteractions from "@/components/video-interactions";
import VideoLoadingOverlay from "@/components/video-loading-overlay";
import VideoAuthPrompt from "@/components/video-auth-prompt";
import { useEvent } from "expo";
import { Ionicons } from "@expo/vector-icons";
import {
  FlashList,
  type FlashListProps,
  type FlashListRef,
  type ListRenderItemInfo,
} from "@shopify/flash-list";
import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  AppState,
  type AppStateStatus,
  ActivityIndicator,
  Alert,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CreatorAvatar from "@/components/creator-avatar";
import { useSession } from "@/context/auth";
import { getVideoAsset, getVideoAssets } from "@/utils/getVideoAssets";
import { attachHls } from "@/utils/hls";
import type { MuxAssetData } from "@/utils/interfaces";
import {
  isVideoSaved,
  savedVideoKey,
  savedVideosKey,
  setVideoSaved,
} from "@/utils/savedVideos";
import {
  getPlayableShorts,
  getPublicPlaybackId,
  type PlayableShort,
} from "@/utils/shorts";

const PAGE_SIZE = 5;
const SHORTS_ASPECT_RATIO = "9:16";

interface ShortsPage {
  videos: MuxAssetData[];
  nextPage: number;
}

type Short = PlayableShort<MuxAssetData>;

interface ShortPageProps {
  appIsActive: boolean;
  isActive: boolean;
  routeIsFocused: boolean;
  short: Short;
  viewportHeight: number;
  viewportWidth: number;
}

function ShortSaveAction({
  assetId,
  onGuestSave,
}: {
  assetId: string;
  onGuestSave: () => void;
}) {
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const queryClient = useQueryClient();
  const {
    data: isSaved,
    isError: isSavedError,
    isFetching: isSavedFetching,
    refetch: refetchSaved,
  } = useQuery({
    queryKey: savedVideoKey(userId, assetId),
    queryFn: () => isVideoSaved(userId, assetId),
    enabled: Boolean(userId && assetId),
  });
  const saveMutation = useMutation({
    mutationFn: ({
      userId,
      assetId,
      saved,
    }: {
      userId: string;
      assetId: string;
      saved: boolean;
    }) => setVideoSaved(userId, assetId, saved),
    onSuccess: (saved, variables) => {
      queryClient.setQueryData(
        savedVideoKey(variables.userId, variables.assetId),
        saved,
      );
      void queryClient.invalidateQueries({
        queryKey: savedVideosKey(variables.userId),
      });
    },
    onError: () =>
      Alert.alert("Save failed", "Please check your connection and try again."),
  });
  const savingThis =
    saveMutation.isPending && saveMutation.variables?.assetId === assetId;
  const saveIsBusy = isSavedFetching || savingThis;

  return (
    <Pressable
      accessibilityLabel={
        isSavedError
          ? "Retry loading saved status"
          : isSaved
            ? "Remove from Library"
            : "Save to Library"
      }
      accessibilityRole="button"
      accessibilityState={{
        busy: isSavedFetching || savingThis,
        disabled: saveIsBusy,
        selected: Boolean(isSaved),
      }}
      disabled={saveIsBusy}
      onPress={() => {
        if (!userId) {
          onGuestSave();
          return;
        }
        if (isSavedError) void refetchSaved();
        else
          saveMutation.mutate({
            userId,
            assetId,
            saved: !isSaved,
          });
      }}
      style={styles.actionButton}
    >
      <View style={[styles.actionIcon, isSaved && styles.savedActionIcon]}>
        {isSavedFetching || savingThis ? (
          <ActivityIndicator
            color={isSaved ? "#000000" : "#FFFFFF"}
            size="small"
          />
        ) : (
          <Ionicons
            color={isSaved ? "#000000" : "#FFFFFF"}
            name={
              isSavedError
                ? "refresh-outline"
                : isSaved
                  ? "bookmark"
                  : "bookmark-outline"
            }
            size={25}
          />
        )}
      </View>
      <Text style={styles.actionLabel}>
        {isSavedError
          ? "Retry"
          : savingThis
            ? "Saving…"
            : isSaved
              ? "Saved"
              : "Save"}
      </Text>
    </Pressable>
  );
}

const ShortPage = memo(function ShortPage({
  appIsActive,
  isActive,
  routeIsFocused,
  short,
  viewportHeight,
  viewportWidth,
}: ShortPageProps) {
  const [pausedAssetId, setPausedAssetId] = useState<string>();
  const [savePromptAssetId, setSavePromptAssetId] = useState<string>();
  const insets = useSafeAreaInsets();
  const pageRef = useRef<View>(null);
  const webVideoRef = useRef<HTMLVideoElement | null>(null);
  const [hlsReady, setHlsReady] = useState(false);
  const [renderedPlaybackId, setRenderedPlaybackId] = useState<string>();
  const manuallyPaused = pausedAssetId === short.asset.id;
  const title =
    typeof short.asset.meta?.title === "string"
      ? short.asset.meta.title.trim()
      : "";
  const streamUrl = `https://stream.mux.com/${short.playbackId}.m3u8`;
  const player = useVideoPlayer(
    // On web hls.js loads the stream (Chrome can't play HLS); elsewhere expo-video does.
    Platform.OS === "web" ? null : { uri: streamUrl, contentType: "hls" },
    (videoPlayer) => {
      videoPlayer.loop = true;
    },
  );
  const playerState = useEvent(player, "statusChange", {
    status: player.status,
  });
  const hasPlaybackError = playerState.status === "error";
  const showPoster = renderedPlaybackId !== short.playbackId;
  const showSpinner =
    isActive && !manuallyPaused &&
    (showPoster || playerState.status === "loading");
  const shouldPlay =
    isActive &&
    routeIsFocused &&
    appIsActive &&
    !manuallyPaused &&
    !hasPlaybackError;

  // Web only: hand the stream to hls.js on the <video> expo-video rendered.
  // Gated on isActive so inactive pages don't download their streams in parallel.
  useEffect(() => {
    if (Platform.OS !== "web" || !isActive) return;
    setHlsReady(false);
    setRenderedPlaybackId(undefined);
    const detach = attachHls(pageRef.current, streamUrl, (video) => {
      webVideoRef.current = video;
      setHlsReady(true);
    });
    return () => {
      webVideoRef.current = null;
      detach();
    };
  }, [isActive, streamUrl]);

  useEffect(() => {
    let current = true;
    if (shouldPlay) {
      if (Platform.OS === "web") {
        const video = webVideoRef.current;
        if (hlsReady && video?.paused) {
          void video.play().catch(() => {
            if (current && video.paused) setPausedAssetId(short.asset.id);
          });
        }
      } else {
        player.play();
      }
    } else {
      player.pause();
    }
    if (!isActive || !routeIsFocused || !appIsActive) {
      if (player.currentTime > 0) player.currentTime = 0;
      setPausedAssetId(undefined);
      setSavePromptAssetId(undefined);
    }
    return () => { current = false; };
  }, [appIsActive, hlsReady, isActive, player, routeIsFocused, shouldPlay, short.asset.id]);

  const togglePlayback = () => {
    const video = webVideoRef.current;
    if (video?.paused) {
      // Safari needs the unmuted play request inside this tap handler.
      setPausedAssetId(undefined);
      void video.play().catch(() => {
        if (webVideoRef.current === video && video.paused) {
          setPausedAssetId(short.asset.id);
        }
      });
      return;
    }

    setPausedAssetId((current) =>
      current === short.asset.id ? undefined : short.asset.id,
    );
  };

  return (
    <View
      accessibilityElementsHidden={!isActive}
      importantForAccessibility={isActive ? "auto" : "no-hide-descendants"}
      ref={pageRef}
      style={[styles.page, { width: viewportWidth, height: viewportHeight }]}
    >
      <VideoView
        contentFit="cover"
        fullscreenOptions={{ enable: false }}
        key={short.playbackId}
        nativeControls={false}
        onFirstFrameRender={() => setRenderedPlaybackId(short.playbackId)}
        playsInline
        player={player}
        style={styles.video}
        surfaceType={Platform.OS === "android" ? "textureView" : undefined}
      />

      {!hasPlaybackError && (showPoster || showSpinner) ? (
        <VideoLoadingOverlay
          contentFit="cover"
          playbackId={showPoster ? short.playbackId : undefined}
          showSpinner={showSpinner}
        />
      ) : null}

      <Pressable
        accessibilityHint={
          hasPlaybackError
            ? undefined
            : "Tap to pause or resume playback"
        }
        accessibilityLabel={
          hasPlaybackError
            ? "This Short is unavailable"
            : `${manuallyPaused ? "Play" : "Pause"} ${title || "short video"}`
        }
        accessibilityRole="button"
        disabled={!isActive || hasPlaybackError}
        onPress={togglePlayback}
        style={StyleSheet.absoluteFill}
      >
        {manuallyPaused ? (
          <View style={styles.pauseIndicator}>
            <Ionicons color="#FFFFFF" name="play" size={38} />
          </View>
        ) : null}

        {hasPlaybackError ? (
          <View style={styles.playbackError}>
            <Text style={styles.stateText}>This Short is unavailable.</Text>
          </View>
        ) : null}
      </Pressable>

      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.9)"]}
        pointerEvents="none"
        style={[
          styles.titleGradient,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
      >
        <View style={styles.creatorRow}>
          <CreatorAvatar
            creator={short.asset.creator}
            size={34}
            style={styles.creatorAvatar}
          />
          <Text numberOfLines={1} style={styles.creatorName}>
            {short.asset.creator?.name || "Creator"}
          </Text>
        </View>
        {title ? (
          <Text numberOfLines={3} style={styles.title}>
            {title}
          </Text>
        ) : null}
      </LinearGradient>

      {!hasPlaybackError ? (
        <View
          style={[
            styles.actionRail,
            { bottom: Math.max(insets.bottom, 16) + 104 },
          ]}
        >
          <VideoInteractions assetId={short.asset.id} title={title} />
          <ShortSaveAction
            assetId={short.asset.id}
            onGuestSave={() => setSavePromptAssetId(short.asset.id)}
          />
        </View>
      ) : null}
      <VideoAuthPrompt
        visible={isActive && routeIsFocused && savePromptAssetId === short.asset.id}
        onClose={() => setSavePromptAssetId(undefined)}
        message="Log in or create an account to save videos to your Library."
      />
    </View>
  );
});

export default function ShortsScreen() {
  const { asset_id } = useLocalSearchParams<{ asset_id?: string }>();
  const selectedAssetId = typeof asset_id === "string" ? asset_id : undefined;
  const [routeIsFocused, setRouteIsFocused] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setRouteIsFocused(true);
      return () => setRouteIsFocused(false);
    }, []),
  );

  // Reopening a card starts at that Short even if the viewer scrolled away from it.
  if (selectedAssetId && !routeIsFocused) return null;

  return (
    <ShortsFeed
      key={selectedAssetId}
      routeIsFocused={routeIsFocused}
      selectedAssetId={selectedAssetId}
    />
  );
}

function ShortsFeed({
  routeIsFocused,
  selectedAssetId,
}: {
  routeIsFocused: boolean;
  selectedAssetId?: string;
}) {
  const [appState, setAppState] = useState<AppStateStatus>(
    AppState.currentState,
  );
  const [activeAssetId, setActiveAssetId] = useState<string>();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const { width: viewportWidth, height: viewportHeight } = viewport;
  const { width: windowWidth } = useWindowDimensions();
  const listRef = useRef<FlashListRef<Short>>(null);
  const insets = useSafeAreaInsets();

  const selectedAssetQuery = useQuery({
    queryKey: ["mux-asset", selectedAssetId],
    queryFn: selectedAssetId ? () => getVideoAsset(selectedAssetId) : skipToken,
  });
  const selectedAsset = selectedAssetQuery.data;
  const selectedPlaybackId = selectedAsset?.aspect_ratio === SHORTS_ASPECT_RATIO
    ? getPublicPlaybackId(selectedAsset.playback_ids)
    : undefined;
  const selectionIsReady = !selectedAssetId || Boolean(selectedPlaybackId);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    isLoading,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["shorts", SHORTS_ASPECT_RATIO, PAGE_SIZE],
    enabled: selectionIsReady,
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<ShortsPage> => ({
      videos: await getVideoAssets(pageParam, PAGE_SIZE, {
        aspectRatio: SHORTS_ASPECT_RATIO,
      }),
      nextPage: pageParam + 1,
    }),
    getNextPageParam: (lastPage) =>
      lastPage.videos.length === PAGE_SIZE ? lastPage.nextPage : undefined,
  });

  const shorts = useMemo(() => {
    if (!selectionIsReady) return [];

    const feed = getPlayableShorts((data?.pages ?? []).map(({ videos }) => videos));
    if (!selectedAsset || !selectedPlaybackId) return feed;

    return [
      { asset: selectedAsset, playbackId: selectedPlaybackId },
      ...feed.filter(({ asset }) => asset.id !== selectedAsset.id),
    ];
  }, [data, selectedAsset, selectedPlaybackId, selectionIsReady]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", setAppState);
    return () => subscription.remove();
  }, []);

  const activeIndex = shorts.findIndex(
    ({ asset }) => asset.id === activeAssetId,
  );

  useEffect(() => {
    if (activeIndex === -1 && shorts[0]) {
      setActiveAssetId(shorts[0].asset.id);
    }
  }, [activeIndex, shorts]);

  useEffect(() => {
    if (
      activeIndex >= 0 &&
      activeIndex >= shorts.length - 2 &&
      hasNextPage &&
      !isFetchNextPageError &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [
    activeIndex,
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    shorts.length,
  ]);

  useEffect(() => {
    if (
      selectionIsReady &&
      !isLoading &&
      shorts.length === 0 &&
      hasNextPage &&
      !isFetchNextPageError &&
      !isFetchingNextPage
    ) {
      void fetchNextPage();
    }
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    isLoading,
    selectionIsReady,
    shorts.length,
  ]);

  const onViewableItemsChanged = useRef<
    NonNullable<FlashListProps<Short>["onViewableItemsChanged"]>
  >(({ viewableItems }) => {
    const visibleShort = viewableItems.find(
      ({ isViewable, item }) => isViewable && item,
    )?.item;
    if (visibleShort) setActiveAssetId(visibleShort.asset.id);
  }).current;
  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 75,
  }).current;

  const renderShort = useCallback(
    ({ item, target }: ListRenderItemInfo<Short>) =>
      target === "Cell" ? (
        <ShortPage
          appIsActive={appState === "active"}
          isActive={item.asset.id === activeAssetId}
          routeIsFocused={routeIsFocused}
          short={item}
          viewportHeight={viewportHeight}
          viewportWidth={viewportWidth}
        />
      ) : (
        <View style={{ width: viewportWidth, height: viewportHeight }} />
      ),
    [activeAssetId, appState, routeIsFocused, viewportHeight, viewportWidth],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewport((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  }, []);

  const viewportIsMeasured = viewportWidth > 0 && viewportHeight > 0;
  const showList = viewportIsMeasured && shorts.length > 0;
  const loading = selectedAssetId ? selectedAssetQuery.isPending : isLoading;
  const loadFailed = selectedAssetId ? selectedAssetQuery.isError : isError;
  const retry = selectedAssetId ? selectedAssetQuery.refetch : refetch;
  const emptyMessage = selectedAssetId
    ? "This Short is unavailable."
    : "No playable Shorts are available yet.";

  return (
    <View onLayout={onLayout} style={styles.root}>
      {routeIsFocused ? <StatusBar style="light" /> : null}

      {showList ? (
        <FlashList
          ref={listRef}
          automaticallyAdjustContentInsets={false}
          bounces={false}
          data={shorts}
          decelerationRate={Platform.OS === "web" ? undefined : "fast"}
          disableIntervalMomentum={Platform.OS !== "web"}
          extraData={`${activeAssetId}:${appState}:${routeIsFocused}`}
          keyExtractor={({ asset }) => asset.id}
          onViewableItemsChanged={onViewableItemsChanged}
          overScrollMode="never"
          pagingEnabled={Platform.OS === "web"}
          renderItem={renderShort}
          showsVerticalScrollIndicator={false}
          snapToInterval={Platform.OS === "web" ? undefined : viewportHeight}
          style={styles.list}
          viewabilityConfig={viewabilityConfig}
        />
      ) : (
        <View style={styles.state}>
          {loading || !viewportIsMeasured ? (
            <ActivityIndicator color="#F5A100" size="large" />
          ) : (
            <>
              <Text style={styles.stateText}>
                {loadFailed ? "Couldn't load Shorts." : emptyMessage}
              </Text>
              {loadFailed ? (
                <Pressable
                  accessibilityLabel="Retry loading Shorts"
                  accessibilityRole="button"
                  onPress={() => void retry()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      )}
      {Platform.OS === "web" && windowWidth >= 800 && showList ? (
        <View style={styles.desktopNavigation}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous Short" disabled={activeIndex <= 0} onPress={() => listRef.current?.scrollToIndex({ index: activeIndex - 1, animated: true })} style={[styles.navigationButton, activeIndex <= 0 && styles.navigationButtonDisabled]}>
            <Ionicons name="chevron-up" size={24} color="#FFFFFF" />
          </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel="Next Short" disabled={activeIndex < 0 || activeIndex >= shorts.length - 1} onPress={() => listRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true })} style={[styles.navigationButton, (activeIndex < 0 || activeIndex >= shorts.length - 1) && styles.navigationButtonDisabled]}>
                  <Ionicons name="chevron-down" size={24} color="#FFFFFF" />
              </Pressable>
        </View>
      ) : null}


      {isFetchingNextPage ? (
        <ActivityIndicator
          color="#F5A100"
          size="small"
          style={[styles.pageNotice, { top: insets.top + 12 }]}
        />
      ) : null}

      {isFetchNextPageError || (showList && isError && !data) ? (
        <Pressable
          accessibilityLabel="Retry loading more Shorts"
          accessibilityRole="button"
          onPress={() => void (isFetchNextPageError ? fetchNextPage() : refetch())}
          style={[
            styles.pageNotice,
            styles.loadMoreError,
            { top: insets.top + 12 },
          ]}
        >
          <Text style={styles.loadMoreErrorText}>Tap to retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopNavigation: { position: "absolute", right: -60, top: "50%", marginTop: -52, gap: 8, zIndex: 10 },
  navigationButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  navigationButtonDisabled: { opacity: 0.35 },
  root: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    backgroundColor: "#000000",
  },
  list: {
    flex: 1,
  },
  page: {
    overflow: "hidden",
    backgroundColor: "#000000",
    ...Platform.select({ web: { scrollSnapAlign: "start" } }),
  },
  video: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  pauseIndicator: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 72,
    height: 72,
    marginTop: -36,
    marginLeft: -36,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  playbackError: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  titleGradient: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    minHeight: 220,
    justifyContent: "flex-end",
    paddingLeft: 20,
    paddingRight: 84,
    paddingTop: 64,
  },
  creatorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  creatorAvatar: {
    marginRight: 9,
  },
  creatorName: {
    flexShrink: 1,
    color: "#FFFFFF",
    fontFamily: "Sora_700Bold",
    fontSize: 14,
  },
  title: {
    color: "#FFFFFF",
    fontFamily: "Sora_700Bold",
    fontSize: 20,
    lineHeight: 27,
    // textShadowColor: "rgba(0,0,0,0.75)",
    // textShadowOffset: { width: 0, height: 1 },
    // textShadowRadius: 4,
  },
  actionRail: {
    position: "absolute",
    right: 10,
    zIndex: 2,
    gap: 14,
  },
  actionButton: {
    minWidth: 58,
    minHeight: 58,
    alignItems: "center",
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  savedActionIcon: {
    backgroundColor: "#F5A100",
  },
  actionLabel: {
    marginTop: 4,
    color: "#FFFFFF",
    fontFamily: "Sora_600SemiBold",
    fontSize: 10,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  stateText: {
    color: "#F4F4F5",
    fontFamily: "Sora_400Regular",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  retryButton: {
    minWidth: 112,
    minHeight: 44,
    marginTop: 18,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5A100",
  },
  retryText: {
    color: "#000000",
    fontFamily: "Sora_600SemiBold",
    fontSize: 14,
  },
  pageNotice: {
    position: "absolute",
    alignSelf: "center",
  },
  loadMoreError: {
    minHeight: 36,
    borderRadius: 18,
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: "rgba(0,0,0,0.75)",
  },
  loadMoreErrorText: {
    color: "#FFFFFF",
    fontFamily: "Sora_600SemiBold",
    fontSize: 12,
  },
});
