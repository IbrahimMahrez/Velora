import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { colors } from "../theme";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260806_133255_956f653f-5d80-4b06-abd5-0f46c98b60fa.mp4";
const POSTER = require("../../assets/hero.png");

// Shared Cinematic Auth Layout used by all auth screens
export default function AuthLayout({
  navRight,
  chip,
  title,
  tagline,
  children,
  footer,
  onBack,
}) {
  const player = useVideoPlayer(VIDEO_URL, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <View style={styles.page}>
      <Image source={POSTER} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      <View pointerEvents="none" style={styles.scrim} />

      <View style={styles.nav}>
        <TouchableOpacity onPress={onBack} disabled={!onBack}>
          <Text style={styles.logo}>VELORA</Text>
        </TouchableOpacity>
        <View style={styles.navRight}>{navRight}</View>
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
        >
          <View style={styles.panel}>
            {chip ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{chip}</Text>
              </View>
            ) : null}
            {title ? <Text style={styles.heading}>{title}</Text> : null}
            {tagline ? <Text style={styles.tagline}>{tagline}</Text> : null}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#000000" },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.42)",
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 54,
    paddingHorizontal: 20,
    paddingBottom: 10,
    zIndex: 2,
  },
  logo: {
    color: "#ffffff",
    fontFamily: "Sora_200ExtraLight",
    fontSize: 21,
    letterSpacing: 3.4,
  },
  navRight: { flexDirection: "row", alignItems: "center", gap: 14 },
  body: { flex: 1, zIndex: 2 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingBottom: 20,
  },
  panel: { width: "100%", maxWidth: 520, alignSelf: "center" },
  chip: {
    backgroundColor: "rgba(255,255,255,0.09)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  chipText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 2.2,
  },
  heading: {
    color: "#ffffff",
    fontFamily: "Sora_200ExtraLight",
    fontSize: 64,
    letterSpacing: 2,
    marginTop: 24,
  },
  tagline: {
    color: colors.textDim,
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
    letterSpacing: 1.6,
    marginTop: 14,
  },
  footer: {
    zIndex: 2,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: "center",
  },
});
