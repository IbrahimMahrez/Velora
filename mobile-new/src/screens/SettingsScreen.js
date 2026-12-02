import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  TextInput,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useSettings } from "../context/SettingsContext";
import { setMoneyCurrency } from "../utils/money";
import { setLanguage, t } from "../i18n/strings";
import { colors, radii } from "../theme";

const LANGUAGES = ["English", "Arabic"];
const CURRENCIES = ["EGP", "USD", "EUR"];
const MONTHS = ["1st", "15th"];

export default function SettingsScreen() {
  const { theme, toggleTheme } = useTheme();
  const { refresh } = useSettings() || {};
  const { logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [changingPass, setChangingPass] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get("/settings");
      setSettings(res.data?.settings || null);
    } catch (err) {
      console.error("Settings fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const update = async (patch) => {
    setSaving(true);
    try {
      const res = await api.put("/settings", patch);
      const merged = { ...(settings || {}), ...patch };
      setSettings(merged);

      // Apply immediately in-app
      if (patch.currency) setMoneyCurrency(patch.currency);
      if (patch.language) setLanguage(patch.language);
      if (patch.theme) {
        // theme already in sync; enforce SecureStore copy too via refresh
      }
      if (refresh) refresh();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (!currentPass || !newPass || !confirmPass) {
      Alert.alert("Validation", "Please fill in all password fields.");
      return;
    }
    if (newPass !== confirmPass) {
      Alert.alert("Validation", "Passwords do not match.");
      return;
    }
    if (newPass.length < 6) {
      Alert.alert("Validation", "New password must be at least 6 characters.");
      return;
    }
    setChangingPass(true);
    try {
      await api.put("/settings/password", {
        currentPassword: currentPass,
        newPassword: newPass,
        confirmPassword: confirmPass,
      });
      Alert.alert("Success", "Password updated.");
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to update password.");
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading your settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const s = settings || {};

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}>
        <Text style={styles.eyebrow}>VELORA</Text>
        <Text style={styles.pageTitle}>{t("settings")}</Text>
        <Text style={styles.subtitle}>{t("settingsSubtitle")}</Text>

        {/* GENERAL */}
        <SectionHeader eyebrow="GENERAL" title={t("settingsGeneralTitle")} />
        <View style={styles.card}>
          <Row label="Language" value={s.language || "English"}>
            <LanguagePicker value={s.language || "English"} onChange={(v) => update({ language: v })} />
          </Row>
          <Divider />
          <Row label="Currency" value={s.currency || "EGP"}>
            <CurrencyPicker value={s.currency || "EGP"} onChange={(v) => update({ currency: v })} />
          </Row>
          <Divider />
          <Row label="Month starts on" value={s.monthStart === 15 ? "15th" : "1st"}>
            <OptionSwitch
              left="1st"
              right="15th"
              value={s.monthStart === 15}
              onChange={(v) => update({ monthStart: v ? 15 : 1 })}
            />
          </Row>
        </View>

        {/* NOTIFICATIONS */}
        <SectionHeader eyebrow="NOTIFICATIONS" title={t("settingsNotifTitle")} />
        <View style={styles.card}>
          <ToggleRow
            label="Email notifications"
            hint="Receive important account updates by email."
            value={!!s.emailNotifications}
            onChange={(v) => update({ emailNotifications: v })}
          />
          <Divider />
          <ToggleRow
            label="Bill reminders"
            hint="Get notified before your bills are due."
            value={!!s.billReminders}
            onChange={(v) => update({ billReminders: v })}
          />
          <Divider />
          <ToggleRow
            label="Subscription reminders"
            hint="Get notified before recurring subscriptions are charged."
            value={!!s.subscriptionReminders}
            onChange={(v) => update({ subscriptionReminders: v })}
          />
          <Divider />
          <ToggleRow
            label="Installment reminders"
            hint="Receive reminders about upcoming installments."
            value={!!s.installmentReminders}
            onChange={(v) => update({ installmentReminders: v })}
          />
          <Divider />
          <ToggleRow
            label="Goal reminders"
            hint="Get occasional reminders to stay on track with savings."
            value={!!s.goalReminders}
            onChange={(v) => update({ goalReminders: v })}
            last
          />
        </View>

        {/* APPEARANCE */}
        <SectionHeader eyebrow="APPEARANCE" title={t("settingsAppearanceTitle")} />
        <View style={styles.card}>
          <ToggleRow
            label="Dark theme"
            hint="Recommended for the liquid-glass experience."
            value={theme === "dark"}
            onChange={(v) => {
              const next = v ? "dark" : "light";
              update({ theme: next });
              if ((theme === "dark") !== (next === "dark")) {
                toggleTheme();
              }
            }}
            last
          />
        </View>

        {/* SECURITY */}
        <SectionHeader eyebrow="SECURITY" title={t("settingsSecurityTitle")} />
        <View style={styles.card}>
          <Text style={styles.passwordLabel}>Current password</Text>
          <TextInput
            style={styles.passwordInput}
            placeholder="Enter current password"
            placeholderTextColor="#666"
            value={currentPass}
            onChangeText={setCurrentPass}
            secureTextEntry
          />
          <Text style={styles.passwordLabel}>New password</Text>
          <TextInput
            style={styles.passwordInput}
            placeholder="Enter new password"
            placeholderTextColor="#666"
            value={newPass}
            onChangeText={setNewPass}
            secureTextEntry
          />
          <Text style={styles.passwordLabel}>Confirm new password</Text>
          <TextInput
            style={styles.passwordInput}
            placeholder="Confirm new password"
            placeholderTextColor="#666"
            value={confirmPass}
            onChangeText={setConfirmPass}
            secureTextEntry
          />
          <TouchableOpacity
            style={styles.updatePassBtn}
            onPress={changePassword}
            disabled={changingPass}
          >
            <Text style={styles.updatePassBtnText}>
              {changingPass ? "UPDATING..." : "UPDATE PASSWORD"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SESSION */}
        <SectionHeader eyebrow="SESSION" title="Current session" />
        <View style={styles.card}>
          <Row label={t("settingsThisDevice")} value="Active" />
          <Divider />
          <TouchableOpacity
            style={styles.signOutRow}
            onPress={handleLogout}
          >
            <Text style={styles.signOutText}>{t("settingsSignOut")}</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <Path
                d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
                stroke="#fb7185"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>

        <Text style={styles.savingNote}>{saving ? "Saving..." : ""}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ eyebrow, title }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionEyebrow}>{eyebrow}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function Row({ label, value, children }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function ToggleRow({ label, hint, value, onChange, last }) {
  return (
    <View style={[styles.toggleRow, !last && styles.toggleRowBorder]}>
      <View style={{ flex: 1, paddingRight: 14 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleHint}>{hint}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "#333", true: "#7d5cff" }}
        thumbColor={value ? "#ffffff" : "#eee"}
      />
    </View>
  );
}

function LanguagePicker({ value, onChange }) {
  return (
    <View style={styles.pillGroup}>
      {LANGUAGES.map((l) => (
        <TouchableOpacity
          key={l}
          style={[styles.pill, value === l && styles.pillActive]}
          onPress={() => onChange(l)}
        >
          <Text style={[styles.pillText, value === l && styles.pillTextActive]}>{l}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function CurrencyPicker({ value, onChange }) {
  return (
    <View style={styles.pillGroup}>
      {CURRENCIES.map((c) => (
        <TouchableOpacity
          key={c}
          style={[styles.pill, value === c && styles.pillActive]}
          onPress={() => onChange(c)}
        >
          <Text style={[styles.pillText, value === c && styles.pillTextActive]}>{c}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function OptionSwitch({ left, right, value, onChange }) {
  return (
    <View style={styles.pillGroup}>
      <TouchableOpacity
        style={[styles.pill, !value && styles.pillActive]}
        onPress={() => onChange(false)}
      >
        <Text style={[styles.pillText, !value && styles.pillTextActive]}>{left}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.pill, value && styles.pillActive]}
        onPress={() => onChange(true)}
      >
        <Text style={[styles.pillText, value && styles.pillTextActive]}>{right}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },

  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 27, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 5, marginBottom: 18 },

  sectionHeader: { marginTop: 10, marginBottom: 8 },
  sectionEyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  sectionTitle: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_500Medium", marginTop: 3 },

  card: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl,
    padding: 16,
    marginBottom: 13,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  rowLabel: { color: "#dddddd", fontSize: 11, fontFamily: "Sora_400Regular" },
  rowValue: { color: "#888", fontSize: 10, fontFamily: "Sora_400Regular", marginTop: 3 },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.07)", marginVertical: 12 },

  pillGroup: { flexDirection: "row", gap: 6 },
  pill: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  pillActive: {
    backgroundColor: "rgba(125,92,255,0.25)",
    borderColor: "rgba(125,92,255,0.5)",
  },
  pillText: { color: "#aaa", fontSize: 9, fontFamily: "Sora_400Regular" },
  pillTextActive: { color: "#c4b5fd" },

  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
  },
  toggleRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },
  toggleLabel: { color: "#dddddd", fontSize: 11, fontFamily: "Sora_400Regular" },
  toggleHint: { color: "#666", fontSize: 9, fontFamily: "Sora_400Regular", marginTop: 4, lineHeight: 13 },

  passwordLabel: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
    marginBottom: 6,
    marginTop: 10,
  },
  passwordInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12,
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Sora_400Regular",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  updatePassBtn: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  updatePassBtnText: {
    color: "#050505",
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 10,
    letterSpacing: 1.6,
  },

  signOutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  signOutText: {
    color: "#fb7185",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 1.8,
  },

  savingNote: { color: "#a78bfa", fontSize: 10, textAlign: "center", marginTop: 6, minHeight: 16 },
});
