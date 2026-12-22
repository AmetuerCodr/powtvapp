import Hls from "hls.js";

type Container = { querySelector?: (selector: string) => HTMLVideoElement | null };

// Chrome/Firefox can't play Mux's HLS natively, and expo-video's web view exposes
// no handle on its <video> — so hls.js takes over the element's source directly.
// expo-video still owns play/pause/seek/events, because it's the same element.
export function attachHls(
  container: unknown,
  url: string,
  onReady: (video: HTMLVideoElement) => void,
): () => void {
  const video = (container as Container | null)?.querySelector?.("video");
  if (!video) return () => {};

  // Set inline playback before attaching the source, including on recycled views.
  video.playsInline = true;

  // Safari can play the HLS stream and its audio directly.
  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.preload = "metadata";
    video.src = url;
    onReady(video);
    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }

  if (Hls.isSupported()) {
    const hls = new Hls();
    hls.on(Hls.Events.MANIFEST_PARSED, () => onReady(video));
    hls.loadSource(url);
    hls.attachMedia(video);
    return () => hls.destroy();
  }

  return () => {};
}
