import Hls from "hls.js";

type Container = { querySelector?: (selector: string) => HTMLVideoElement | null };

// expo-video's web view exposes no video handle, so attach the stream directly.
// expo-video still owns play/pause/seek/events, because it's the same element.
export function attachHls(
  container: unknown,
  url: string,
  onReady: (video: HTMLVideoElement) => void,
  onError?: () => void,
): () => void {
  const video = (container as Container | null)?.querySelector?.("video");
  if (!video) return () => {};

  // Set inline playback before attaching the source, including on recycled views.
  video.playsInline = true;

  const hlsJsSupported = Hls.isSupported();
  // Chrome can report native HLS support even when it can't play the stream.
  // Keep native playback on Safari and use hls.js when MSE is available elsewhere.
  if (
    video.canPlayType("application/vnd.apple.mpegurl") &&
    ("ManagedMediaSource" in window || !hlsJsSupported)
  ) {
    video.preload = "metadata";
    video.src = url;
    onReady(video);
    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }

  if (hlsJsSupported) {
    const hls = new Hls();
    hls.on(Hls.Events.MANIFEST_PARSED, () => onReady(video));
    if (onError) {
      hls.on(Hls.Events.ERROR, (_event, { fatal }) => {
        if (fatal) onError();
      });
    }
    hls.loadSource(url);
    hls.attachMedia(video);
    return () => hls.destroy();
  }

  onError?.();
  return () => {};
}
