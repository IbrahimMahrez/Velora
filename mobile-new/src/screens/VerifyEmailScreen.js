import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "./AuthLayout";
import { colors } from "../theme";

const COOLDOWN_SECONDS = 30;

export default function VerifyEmailScreen({ onGoToLogin }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { user, logout } = useAuth();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const handleVerify = async () => {
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setError("Please enter the 6-digit code sent to your email.");
      return;
    }
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.post("/auth/verify-email", { code: trimmed });
      setSuccess("Email verified successfully.");
      onGoToLogin();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data ||
          "Verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/auth/send-verification");
      setSuccess("Verification code sent. Check your email.");
      setCooldown(COOLDOWN_SECONDS);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data ||
          "Unable to resend code."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      onBack={onGoToLogin}
      navRight={<View style={{ width: 40 }} />}
      chip="[ CHECK YOUR EMAIL ]"
      title="Verify your email"
      tagline="We sent a 6-digit code to your email. Enter it below to activate your account."
      footer={
        <Text style={styles.footerText}>
          By accessing Velora, you agree to our{" "}
          <Text style={styles.footerLink}>Privacy Notice</Text> and{" "}
          <Text style={styles.footerLink}>Service Contract</Text>.
        </Text>
      }
    >
      <View style={styles.form}>
        <TextInput
          placeholder="Verification code"
          placeholderTextColor={colors.textDim}
          value={code}
          onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
          keyboardType="numeric"
          maxLength={6}
          autoComplete="one-time-code"
          editable={!loading}
          style={[styles.input, styles.codeInput]}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {success ? <Text style={styles.successText}>{success}</Text> : null}

        <TouchableOpacity
          style={styles.btnSolid}
          onPress={handleVerify}
          disabled={loading}
          activeOpacity={0.7}
        >
          <Text style={styles.btnSolidText}>
            {loading ? "VERIFYING..." : "VERIFY EMAIL"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnGhost}
          onPress={handleResend}
          disabled={resending || cooldown > 0}
          activeOpacity={0.7}
        >
          <Text style={styles.btnGhostText}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={onGoToLogin} style={styles.backWrap}>
        <Text style={styles.backText}>← BACK TO LOGIN</Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { width: "100%", marginTop: 30, gap: 18 },
  input: {
    color: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
    paddingVertical: 12,
    fontFamily: "Sora_300Light",
    fontSize: 24,
    letterSpacing: 12,
    textAlign: "center",
  },
  codeInput: {},
  error: {
    color: "rgba(255,255,255,0.72)",
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
    textAlign: "center",
  },
  successText: {
    color: "#34d399",
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
    textAlign: "center",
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
  btnGhost: {
    backgroundColor: colors.fillGhost,
    paddingVertical: 17,
    alignItems: "center",
  },
  btnGhostText: {
    color: colors.textDimmer,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 1.8,
  },
  backWrap: { alignSelf: "center", marginTop: 22 },
  backText: {
    color: colors.textDim,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 1.8,
  },
  footerText: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: "300",
    textAlign: "center",
    lineHeight: 20,
  },
  footerLink: { color: "#ffffff", textDecorationLine: "underline" },
});
