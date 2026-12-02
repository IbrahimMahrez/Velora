import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Pressable,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import api from "../api";
import { t } from "../i18n/strings";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { colors, radii } from "../theme";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get("/users/profile");
      const data = res.data?.user || res.data?.profile || res.data || null;
      setProfile(data);
      setName(data?.name || "");
      setOccupation(data?.occupation || "");
    } catch (err) {
      console.error("Profile fetch error:", err.message);
      setProfile(user || null);
      setName(user?.name || "");
      setOccupation(user?.occupation || "");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const name0 = profile?.name || user?.name || "User";
  const email = profile?.email || user?.email || "";
  const avatarChar = name0.charAt(0).toUpperCase();
  const plan = profile?.plan || user?.plan || null;
  const planName = plan?.name || plan || "Free";
  const isVerified = profile?.isVerified ?? user?.isVerified ?? false;

  const saveProfile = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Name is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await api.put("/users/profile", {
        name: name.trim(),
        occupation: occupation.trim(),
      });
      setProfile(res.data?.user || res.data?.profile || { ...profile, name: name.trim(), occupation: occupation.trim() });
      setEditOpen(false);
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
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
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}>
        <Text style={styles.eyebrow}>{t("profileEyebrow")}</Text>
        <Text style={styles.pageTitle}>{t("profileTitle")}</Text>
        <Text style={styles.subtitle}>{t("profileSubtitle")}</Text>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarChar}>{avatarChar}</Text>
          </View>
          <Text style={styles.profileName}>{name0}</Text>
          <Text style={styles.profileEmail}>{email}</Text>
          <Text style={styles.profileOcc}>
            {profile?.occupation || user?.occupation || "No occupation added"}
          </Text>
          <View style={styles.verifyRow}>
            <View style={[styles.verifyDot, isVerified && styles.verifyDotOn]} />
            <Text style={styles.verifyText}>{isVerified ? "VERIFIED" : "NOT VERIFIED"}</Text>
          </View>
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditOpen(true)}>
            <Text style={styles.editBtnText}>{t("profileEdit")}</Text>
          </TouchableOpacity>
        </View>

        {/* Membership card */}
        <Text style={styles.sectionLabel}>{t("familyMembers")}HIP</Text>
        <View style={styles.membershipCard}>
          <View style={styles.membershipHeader}>
            <View>
              <Text style={styles.memberEyebrow}>VELORA {planName.toUpperCase()} MEMBER</Text>
              <Text style={styles.memberName}>{planName} Membership</Text>
            </View>
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
              <Path
                d="M7 4h10l4 6-9 10L3 10l4-6z"
                stroke="#a78bfa"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </Svg>
          </View>
          <View style={styles.membershipDivider} />
          <View style={styles.membershipRow}>
            <Text style={styles.membershipLabel}>PLAN</Text>
            <Text style={styles.membershipValue}>{planName}</Text>
          </View>
          <View style={styles.membershipRow}>
            <Text style={styles.membershipLabel}>STATUS</Text>
            <View style={styles.activePill}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.membershipRow}>
            <Text style={styles.membershipLabel}>{t("profileEyebrow")}</Text>
            <Text style={styles.membershipValue}>Personal</Text>
          </View>
        </View>

        {/* Account settings */}
        <Text style={styles.sectionLabel}>{t("profileAccountSettings")}</Text>
        <View style={styles.settingsList}>
          <SettingsRow
            title="Personal information"
            hint="Name, email and occupation"
            onPress={() => setEditOpen(true)}
          />
          <Divider />
          <SettingsRow
            title="Dark mode"
            hint={theme === "dark" ? "Currently dark" : "Currently light"}
            rightSwitch={theme === "dark"}
            onPress={toggleTheme}
          />
          <Divider />
          <TouchableOpacity style={styles.settingsRow} onPress={handleLogout}>
            <View style={styles.settingsRowText}>
              <Text style={styles.settingsRowTitle}>Sign out</Text>
              <Text style={styles.settingsRowHint}>End this session on this device</Text>
            </View>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
              <Path
                d="M9 6l6 6-6 6"
                stroke="#fb7185"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>

        <Text style={styles.protectedNote}>
          Your account is protected. Your information is securely stored with Velora.
        </Text>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editOpen} animationType="slide" transparent onRequestClose={() => setEditOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Edit profile</Text>
            <Text style={styles.modalHint}>Update your personal information.</Text>

            <Text style={styles.inputLabel}>Full name</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Your name"
              placeholderTextColor="#666"
              value={name}
              onChangeText={setName}
              autoFocus
            />

            <Text style={styles.inputLabel}>Occupation</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Software Developer"
              placeholderTextColor="#666"
              value={occupation}
              onChangeText={setOccupation}
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveProfile} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : t("expensesSaveChanges")}</Text>
            </TouchableOpacity></ScrollView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function SettingsRow({ title, hint, onPress, rightSwitch }) {
  return (
    <TouchableOpacity style={styles.settingsRow} onPress={onPress}>
      <View style={styles.settingsRowText}>
        <Text style={styles.settingsRowTitle}>{title}</Text>
        <Text style={styles.settingsRowHint}>{hint}</Text>
      </View>
      {typeof rightSwitch === "boolean" ? (
        <View style={[styles.switchTrack, rightSwitch && styles.switchTrackOn]}>
          <View style={[styles.switchThumb, rightSwitch && styles.switchThumbOn]} />
        </View>
      ) : (
        <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
          <Path
            d="M9 6l6 6-6 6"
            stroke="#777"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      )}
    </TouchableOpacity>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },

  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 27, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 5, marginBottom: 18 },

  profileCard: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xxl,
    padding: 26,
    alignItems: "center",
    marginBottom: 20,
  },
  avatarLarge: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  avatarChar: { color: "#050505", fontSize: 36, fontFamily: "Sora_600SemiBold" },
  profileName: { color: "#ffffff", fontSize: 20, fontFamily: "Sora_500Medium", letterSpacing: -0.5 },
  profileEmail: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular", marginTop: 4 },
  profileOcc: { color: "#aaaaaa", fontSize: 10, fontFamily: "Sora_400Regular", marginTop: 10 },
  verifyRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  verifyDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fb7185" },
  verifyDotOn: { backgroundColor: "#10b981" },
  verifyText: { color: "#999", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.5 },
  editBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 26,
    marginTop: 14,
  },
  editBtnText: { color: "#ffffff", fontSize: 9, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },

  sectionLabel: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginBottom: 8,
    marginLeft: 2,
  },

  membershipCard: {
    backgroundColor: "rgba(124,58,237,0.14)",
    borderWidth: 1,
    borderColor: "rgba(125,92,255,0.35)",
    borderRadius: radii.xxl,
    padding: 20,
    marginBottom: 20,
  },
  membershipHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  memberEyebrow: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  memberName: { color: "#ffffff", fontSize: 17, fontFamily: "Sora_500Medium", marginTop: 6 },
  membershipDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.12)", marginVertical: 14 },
  membershipRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 7 },
  membershipLabel: { color: "#888", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.4 },
  membershipValue: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_500Medium" },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16,185,129,0.15)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#34d399" },
  activeText: { color: "#34d399", fontSize: 9, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1 },

  settingsList: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl,
    paddingVertical: 4,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    gap: 12,
  },
  settingsRowText: { flex: 1, gap: 3 },
  settingsRowTitle: { color: "#dddddd", fontSize: 12, fontFamily: "Sora_400Regular" },
  settingsRowHint: { color: "#666", fontSize: 9, fontFamily: "Sora_400Regular" },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.06)" },

  switchTrack: {
    width: 42,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#333",
    justifyContent: "center",
    padding: 2,
  },
  switchTrackOn: { backgroundColor: "#7d5cff" },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  switchThumbOn: { alignSelf: "flex-end" },

  protectedNote: { color: "#555", fontSize: 9, textAlign: "center", lineHeight: 15, marginTop: 4 },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    padding: 20,
    paddingBottom: 36,
  },
  modalHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitle: { color: "#ffffff", fontSize: 19, fontFamily: "Sora_500Medium" },
  modalHint: { color: "#888", fontSize: 10, fontFamily: "Sora_400Regular", marginTop: 4, marginBottom: 4 },
  inputLabel: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginTop: 14,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12,
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Sora_400Regular",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  saveBtn: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 18,
  },
  saveBtnText: {
    color: "#050505",
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 11,
    letterSpacing: 1.6,
  },
});
