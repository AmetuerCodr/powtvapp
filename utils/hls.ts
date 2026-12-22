// Native players decode HLS themselves — expo-video owns the source there.
export function attachHls(
  _container: unknown,
  _url: string,
  _onReady: (video: HTMLVideoElement) => void,
): () => void {
  return () => {};
}
