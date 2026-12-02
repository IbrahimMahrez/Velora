import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import api from "../api";
import AuthLayout from "./AuthLayout";
import { colors } from "../theme";

export default function ResetPasswordScreen({ onGoToLogin }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!password || !confirmPassword) {
      Alert.alert("Validation", "Please fill in all fields.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Validation", "Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", {
        password,
        confirmPassword,
      });
      Alert.alert("Success", res.data?.message || "Password updated.", [
        { text: "OK", onPress: onGoToLogin },
      ]);
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || err.message || "Failed to reset password."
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
      chip="[ SECURITY RESTORATION ]"
      title="RESET"
      tagline="CREATE A NEW PASSWORD FOR YOUR ACCOUNT."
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
          placeholder="New Password"
          placeholderTextColor={colors.textDim}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          editable={!loading}
          style={styles.input}
        />
        <TextInput
          placeholder="Confirm Password"
          placeholderTextColor={colors.textDim}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoComplete="new-password"
          editable={!loading}
          style={styles.input}
        />

        <TouchableOpacity
          style={styles.btnSolid}
          onPress={handleReset}
          disabled={loading}
          activeOpacity={0.7}
        >
          <Text style={styles.btnSolidText}>
            {loading ? "RESETTING..." : "RESET PASSWORD"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onGoToLogin} style={styles.backWrap}>
          <Text style={styles.backText}>BACK TO LOGIN</Text>
        </TouchableOpacity>
      </View>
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
  footerText: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: "300",
    textAlign: "center",
    lineHeight: 20,
  },
  footerLink: { color: "#ffffff", textDecorationLine: "underline" },
});
