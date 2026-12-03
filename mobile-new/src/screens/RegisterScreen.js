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
  Image,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import api from "../api";
import { t } from "../i18n/strings";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260806_133255_956f653f-5d80-4b06-abd5-0f46c98b60fa.mp4";
const POSTER = require("../../assets/hero.png");

export default function RegisterScreen({ onGoToLogin }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [occupation, setOccupation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const player = useVideoPlayer(VIDEO_URL, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const handleRegister = async () => {
    if (!name || !email || !password || !occupation) {
      setError("Please complete all fields.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/register", {
        name,
        email,
        password,
        occupation,
      });
      const data = res.data || {};

      if (data.requiresVerification || data.needsVerification) {
        if (data.token && data.user) {
          login(data.user, data.token);
        }
      } else if (data.token && data.user) {
        login(data.user, data.token);
      } else if (data.message) {
        setError(data.message);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data ||
          "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={styles.logo}>VELORA</Text>
        <TouchableOpacity style={styles.navButton} onPress={onGoToLogin}>
          <Text style={styles.navButtonText}>LOGIN</Text>
        </TouchableOpacity>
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
            <View style={styles.chip}>
              <Text style={styles.chipText}>[ CREATE ACCOUNT ]</Text>
            </View>

            <Text style={styles.heading}>VELORA</Text>
            <Text style={styles.tagline}>BUILD YOUR {t("dashboardWorkspace")}.</Text>

            <View style={styles.form}>
              <TextInput
                placeholder="Full Name"
                placeholderTextColor={colors.textDim}
                value={name}
                onChangeText={setName}
                editable={!loading}
                autoComplete="name"
                style={styles.input}
              />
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
                autoComplete="new-password"
                editable={!loading}
                style={styles.input}
              />
              <TextInput
                placeholder="Occupation"
                placeholderTextColor={colors.textDim}
                value={occupation}
                onChangeText={setOccupation}
                editable={!loading}
                style={styles.input}
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <TouchableOpacity
                style={styles.btnGhost}
                disabled={loading}
                onPress={handleRegister}
                activeOpacity={0.7}
              >
                <Text style={styles.btnGhostText}>
                  {loading ? "CREATING..." : "CREATE ACCOUNT"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSolid}
                disabled={loading}
                onPress={handleRegister}
                activeOpacity={0.7}
              >
                <Text style={styles.btnSolidText}>
                  {loading ? "PLEASE WAIT..." : "CREATE ACCOUNT"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={onGoToLogin} style={styles.forgotWrap}>
              <Text style={styles.forgotText}>REMEMBERED YOUR PASSWORD?</Text>
            </TouchableOpacity>

            <View style={styles.registerRow}>
              <Text style={styles.registerMuted}>ALREADY HAVE AN ACCOUNT? </Text>
              <TouchableOpacity onPress={onGoToLogin}>
                <Text style={styles.registerLink}>SIGN IN</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By creating a Velora account, you agree to our{" "}
          <Text style={styles.footerLink}>Privacy Notice</Text> and{" "}
          <Text style={styles.footerLink}>Service Contract</Text>.
        </Text>
      </View>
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
  navButton: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  navButtonText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 1.8,
  },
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
    fontSize: 10,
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
  form: { width: "100%", marginTop: 30, gap: 18 },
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
});
