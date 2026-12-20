import Hls from "hls.js";

type Container = { querySelector?: (selector: string) => HTMLVideoElement | null };

// Chrome/Firefox can't play Mux's HLS natively, and expo-video's web view exposes
// no handle on its <video> — so hls.js takes over the element's source directly.
// expo-video still owns play/pause/seek/events, because it's the same element.
export function attachHls(
  container: unknown,
  url: string,
  onReady: () => void,
): () => void {
  const video = (container as Container | null)?.querySelector?.("video");
  if (!video) return () => {};

  // hls.js handles HLS everywhere the native implementation doesn't (i.e. Chrome).
  if (Hls.isSupported()) {
    const hls = new Hls();
    hls.on(Hls.Events.MANIFEST_PARSED, onReady);
    hls.loadSource(url);
    hls.attachMedia(video);
    return () => hls.destroy();
  }

  // No hls.js available → fall back to native HLS (Safari reports "probably").
  if (video.canPlayType("application/vnd.apple.mpegurl") === "probably") {
    video.src = url;
    video.addEventListener("loadedmetadata", onReady, { once: true });
    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }

  return () => {};
}
