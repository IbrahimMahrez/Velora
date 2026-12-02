import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import api from "../api";
import { t } from "../i18n/strings";
import AuthLayout from "./AuthLayout";
import { colors } from "../theme";

export default function ForgotPasswordScreen({ onGoToLogin }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const response = await api.post("/auth/forgetpassword", { email: email.trim() });
      setSuccess(
        response.data?.message ||
          "Password reset link sent successfully. Check your email."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data ||
          "Unable to send reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      onBack={onGoToLogin}
      navRight={
        <TouchableOpacity style={styles.navButton} onPress={onGoToLogin}>
          <Text style={styles.navButtonText}>LOGIN</Text>
        </TouchableOpacity>
      }
      chip={t("accountRecoveryChip")}
      title="RECOVER"
      tagline={t("yourWorkspace")}
      footer={
        <Text style={styles.footerText}>
          By accessing Velora, you agree to our{" "}
          <Text style={styles.footerLink}>Privacy Notice</Text> and{" "}
          <Text style={styles.footerLink}>Service Contract</Text>.
        </Text>
      }
    >
      {success ? (
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Text style={styles.successCheck}>✓</Text>
          </View>
          <Text style={styles.successTitle}>CHECK YOUR EMAIL</Text>
          <Text style={styles.successBody}>{success}</Text>
          <TouchableOpacity style={styles.btnSolid} onPress={onGoToLogin}>
            <Text style={styles.btnSolidText}>RETURN TO LOGIN</Text>
          </TouchableOpacity>
        </View>
      ) : (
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

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={styles.btnSolid}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.btnSolidText}>
              {loading ? "SENDING..." : "SEND RESET LINK"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onGoToLogin} style={styles.backWrap}>
            <Text style={styles.backText}>BACK TO LOGIN</Text>
          </TouchableOpacity>
        </View>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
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
  form: { width: "100%", marginTop: 30, gap: 18 },
  input: {
    color: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
    paddingVertical: 12,
    fontFamily: "Sora_300Light",
    fontSize: 16,
  },
  error: {
    color: "rgba(255,255,255,0.72)",
    fontFamily: "JetBrainsMono_300Light",
    fontSize: 11,
  },
  btnSolid: {
    backgroundColor: colors.fillSolid,
    paddingVertical: 17,
    alignItems: "center",
    marginTop: 4,
  },
  btnSolidText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 2,
  },
  backWrap: { alignSelf: "center", marginTop: 22 },
  backText: {
    color: colors.textDim,
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 1.8,
  },
  successWrap: { marginTop: 30, alignItems: "center", gap: 16 },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  successCheck: { color: "#ffffff", fontSize: 28 },
  successTitle: {
    color: "#ffffff",
    fontFamily: "Sora_300Light",
    fontSize: 24,
    letterSpacing: 2,
  },
  successBody: {
    color: colors.textDim,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 22,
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
