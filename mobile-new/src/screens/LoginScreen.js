import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { t } from "../i18n/strings";
import { colors } from "../theme";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260806_133255_956f653f-5d80-4b06-abd5-0f46c98b60fa.mp4";

const POSTER = require("../../assets/hero.png");

export default function LoginScreen({ onGoToRegister, onGoToForgot }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const player = useVideoPlayer(VIDEO_URL, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token, user } = res.data;

      if (user?.requiresVerification || user?.isVerified === false) {
        login(user, token);
      } else {
        login(user, token);
      }
    } catch (err) {
      const data = err.response?.data || {};
      if (
        err.response?.status === 403 &&
        (data.needsVerification || data.requiresVerification)
      ) {
        if (data.token && data.user) login(data.user, data.token);
      } else {
        setError(
          data.message ||
            err.response?.data ||
            "Unable to login. Please check your credentials."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.page}>
      {/* Background video with poster fallback */}
      <Image source={POSTER} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      {/* Cinematic scrim */}
      <View pointerEvents="none" style={styles.scrim} />

      {/* Navigation */}
      <View style={styles.nav}>
        <Text style={styles.logo}>VELORA</Text>
        <View style={styles.navRight}>
          <Text style={styles.navHint}>{t("newToVelora")}</Text>
          <TouchableOpacity style={styles.navButton} onPress={onGoToRegister}>
            <Text style={styles.navButtonText}>{t("joinUp")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main body */}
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
            <View style={styles.chip}>
              <Text style={styles.chipText}>{t("financialEntry")}</Text>
            </View>

            <Text style={styles.heading}>VELORA</Text>
            <Text style={styles.tagline}>{t("yourWorkspace")}</Text>

            <View style={styles.form}>
              <TextInput
                placeholder="Email"
                placeholderTextColor={colors.textDim}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                editable={!loading}
                style={styles.input}
              />
              <TextInput
                placeholder="Password"
                placeholderTextColor={colors.textDim}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="current-password"
                editable={!loading}
                style={styles.input}
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <TouchableOpacity
                style={styles.btnGhost}
                disabled={loading}
                onPress={handleLogin}
                activeOpacity={0.7}
              >
                <Text style={styles.btnGhostText}>
                  {loading ? "AUTHENTICATING..." : "PROCEED USING EMAIL"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSolid}
                disabled={loading}
                onPress={handleLogin}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSolidText}>
                  {loading ? "PLEASE WAIT..." : t("accessBtn").toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={onGoToForgot} style={styles.forgotWrap}>
              <Text style={styles.forgotText}>FORGOT YOUR PASSWORD?</Text>
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <Text style={styles.registerMuted}>DON'T HAVE AN ACCOUNT? </Text>
              <TouchableOpacity onPress={onGoToRegister}>
                <Text style={styles.registerLink}>CREATE ONE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By accessing Velora, you agree to our{" "}
          <Text style={styles.footerLink}>Privacy Notice</Text> and{" "}
          <Text style={styles.footerLink}>Service Contract</Text>.
        </Text>
      </View>

      {loading && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#000000",
  },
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
  navRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  navHint: {
    color: colors.textDimmer,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 9,
    letterSpacing: 1.4,
    display: "none",
  },
  navButton: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  navButtonText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 1.8,
  },
  body: {
    flex: 1,
    zIndex: 2,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingBottom: 20,
  },
  panel: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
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
    fontSize: 84,
    letterSpacing: 2.5,
    lineHeight: 80,
    marginTop: 26,
  },
  tagline: {
    color: colors.textDim,
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
    letterSpacing: 1.6,
    marginTop: 14,
  },
  form: {
    width: "100%",
    marginTop: 30,
    gap: 18,
  },
  input: {
    color: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
    paddingVertical: 12,
    fontFamily: "Sora_300Light",
    fontSize: 16,
    fontWeight: "300",
  },
  error: {
    color: "rgba(255,255,255,0.72)",
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
    letterSpacing: 0.4,
  },
  btnGhost: {
    backgroundColor: colors.fillGhost,
    paddingVertical: 17,
    alignItems: "center",
  },
  btnGhostText: {
    color: colors.textDimmer,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 2,
  },
  btnSolid: {
    backgroundColor: colors.fillSolid,
    paddingVertical: 17,
    alignItems: "center",
  },
  btnSolidText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 2,
  },
  forgotWrap: {
    alignSelf: "center",
    marginTop: 26,
  },
  forgotText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 1.8,
  },
  registerRow: {
    flexDirection: "row",
    alignSelf: "center",
    marginTop: 20,
  },
  registerMuted: {
    color: colors.textDimmer,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 9,
    letterSpacing: 1,
  },
  registerLink: {
    color: "#ffffff",
    textDecorationLine: "underline",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 9,
    letterSpacing: 1,
  },
  footer: {
    zIndex: 2,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  footerText: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: "300",
    textAlign: "center",
    lineHeight: 20,
  },
  footerLink: {
    color: "#ffffff",
    textDecorationLine: "underline",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
});
