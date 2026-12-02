import { useEffect, useRef } from "react";
import Hls from "hls.js";

const HLS_URL =
  "https://stream.mux.com/kimF2ha9zLrX64H00UgLGPflCzNtl1T0215MlAmeOztv8.m3u8";
const MP4_FALLBACK_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260806_133255_956f653f-5d80-4b06-abd5-0f46c98b60fa.mp4";

function BackgroundVideo() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    let hls;
    let usingFallback = false;

    const playVideo = () => {
      video.play().catch(() => {
        // Autoplay can be blocked by browser settings; native controls are
        // intentionally hidden for this decorative background.
      });
    };

    const useFallback = () => {
      if (usingFallback) return;
      usingFallback = true;
      hls?.destroy();
      hls = undefined;
      video.src = MP4_FALLBACK_URL;
      video.load();
    };

    video.addEventListener("canplay", playVideo);
    video.addEventListener("error", useFallback);

    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.on(Hls.Events.MANIFEST_PARSED, playVideo);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) useFallback();
      });
      hls.loadSource(HLS_URL);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = HLS_URL;
    } else {
      useFallback();
    }

    return () => {
      video.removeEventListener("canplay", playVideo);
      video.removeEventListener("error", useFallback);
      hls?.destroy();
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export default BackgroundVideo;
