import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { colors, radii } from "../theme";
import Svg, { Path } from "react-native-svg";

export default function FamilyScreen() {
  const [family, setFamily] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [familyName, setFamilyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchFamily = useCallback(async () => {
    try {
      const res = await api.get("/family");
      setFamily(res.data?.family || null);
    } catch (err) {
      console.error("Family fetch error:", err.message);
      setFamily(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFamily();
  }, [fetchFamily]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFamily();
  };

  const createFamily = async () => {
    if (!familyName.trim() || familyName.trim().length < 2) {
      Alert.alert("Validation", "Please enter a family name.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/family", { name: familyName.trim() });
      setCreateOpen(false);
      setFamilyName("");
      fetchFamily();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to create family.");
    } finally {
      setSaving(false);
    }
  };

  const joinFamily = async () => {
    if (!inviteCode.trim() || inviteCode.trim().length < 4) {
      Alert.alert("Validation", "Please enter a valid invite code.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/family/join", { inviteCode: inviteCode.trim().toUpperCase() });
      setJoinOpen(false);
      setInviteCode("");
      fetchFamily();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to join family.");
    } finally {
      setSaving(false);
    }
  };

  const leaveFamily = () => {
    Alert.alert(
      "Leave family?",
      "You'll lose access to the shared budget and all members.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await api.post("/family/leave");
              fetchFamily();
            } catch (err) {
              Alert.alert("Error", err.response?.data?.message || "Unable to leave.");
            }
          },
        },
      ]
    );
  };

  const copyCode = async () => {
    if (!family?.inviteCode) return;
    try {
      await Clipboard.setStringAsync(family.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading your family...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Empty state — no family yet
  if (!family) {
    return (
      <SafeAreaView style={styles.page}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}>
          <Text style={styles.eyebrow}>{t("familyEyebrow")}</Text>
          <Text style={styles.pageTitle}>{t("familyTitle")}</Text>
          <Text style={styles.subtitle}>{t("familySubtitle")}</Text>

          <View style={styles.emptyCard}>
            <Svg width={54} height={54} viewBox="0 0 24 24" fill="none">
              <Path
                d="M9 11a3.5 3.5 0 1 0 0-7M2 21a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M18.5 14a7 7 0 0 1 3.5 7"
                stroke="#7d5cff"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text style={styles.emptyTitle}>{t("familyNoFamily")}</Text>
            <Text style={styles.emptyHint}>
              {t("familyEmptyHint")}
            </Text>

            <TouchableOpacity style={styles.primaryBtn} onPress={() => setCreateOpen(true)}>
              <Text style={styles.primaryBtnText}>{t("familyCreate")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.joinBtn} onPress={() => setJoinOpen(true)}>
              <Text style={styles.joinBtnText}>{t("familyJoin")}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <CreateModal visible={createOpen} name={familyName} setName={setFamilyName} onCreate={createFamily} onClose={() => setCreateOpen(false)} saving={saving} />
        <JoinModal visible={joinOpen} code={inviteCode} setCode={setInviteCode} onJoin={joinFamily} onClose={() => setJoinOpen(false)} saving={saving} />
      </SafeAreaView>
    );
  }

  const budgetPercent = Math.min(100, Number(family.budget?.percent) || 0);

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7d5cff" />}
      >
        <Text style={styles.eyebrow}>{t("familyEyebrow")}</Text>
        <Text style={styles.pageTitle}>{t("familyTitle")}</Text>
        <Text style={styles.subtitle}>{family.name}</Text>

        {/* Invite code */}
        <View style={styles.inviteCard}>
          <View>
            <Text style={styles.inviteLabel}>{t("familyInviteCode")}</Text>
            <Text style={styles.inviteCode}>{family.inviteCode}</Text>
          </View>
          <TouchableOpacity style={styles.copyBtn} onPress={copyCode}>
            <Text style={styles.copyBtnText}>{copied ? "COPIED ✓" : "COPY"}</Text>
          </TouchableOpacity>
        </View>

        {/* Budget progress */}
        <View style={styles.budgetCard}>
          <View style={styles.budgetHeader}>
            <Text style={styles.budgetLabel}>{t("familyBudget")}</Text>
            <Text style={styles.budgetPercent}>{budgetPercent}%</Text>
          </View>
          <Text style={styles.budgetAmount}>
            {formatMoney(family.budget?.spent)}{" "}
            <Text style={styles.budgetOf}>of {formatMoney(family.budget?.amount)}</Text>
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${budgetPercent}%` }]} />
          </View>
        </View>

        {/* Members */}
        <Text style={styles.sectionLabel}>{t("familyMembers")} ({family.members?.length || 0})</Text>
        {Array.isArray(family.members) && family.members.map((member) => {
          const isOwner = member._id === family.owner?._id || member._id === family.owner;
          const memberStat = Array.isArray(family.stats)
            ? family.stats.find((s) => String(s.userId) === String(member._id))
            : null;
          return (
            <View key={member._id} style={styles.memberRow}>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberInitial}>
                  {(member.name || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.name || "Member"}</Text>
                <Text style={styles.memberRole}>{isOwner ? "Owner" : "Member"}</Text>
              </View>
              <Text style={styles.memberSpend}>{formatMoney(memberStat?.monthTotal || 0)}</Text>
            </View>
          );
        })}

        <TouchableOpacity style={styles.leaveBtn} onPress={leaveFamily}>
          <Text style={styles.leaveBtnText}>{t("familyLeave")}</Text>
        </TouchableOpacity>
      </ScrollView>

      <CreateModal visible={createOpen} name={familyName} setName={setFamilyName} onCreate={createFamily} onClose={() => setCreateOpen(false)} saving={saving} />
      <JoinModal visible={joinOpen} code={inviteCode} setCode={setInviteCode} onJoin={joinFamily} onClose={() => setJoinOpen(false)} saving={saving} />
    </SafeAreaView>
  );
}

function CreateModal({ visible, name, setName, onCreate, onClose, saving }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Create a family</Text>
          <Text style={styles.inputLabel}>Family name</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="e.g. The Ahmed Family"
            placeholderTextColor="#666"
            value={name}
            onChangeText={setName}
            autoFocus
          />
          <TouchableOpacity style={styles.saveBtn} onPress={onCreate} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? "CREATING..." : t("familyCreate")}</Text>
          </TouchableOpacity></ScrollView>
      </Pressable>
    </Modal>
  );
}

function JoinModal({ visible, code, setCode, onJoin, onClose, saving }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Join a family</Text>
          <Text style={styles.inputLabel}>Invite code</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="e.g. AB12CD"
            placeholderTextColor="#666"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            autoCapitalize="characters"
            autoFocus
          />
          <TouchableOpacity style={styles.saveBtn} onPress={onJoin} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? "JOINING..." : "JOIN FAMILY"}</Text>
          </TouchableOpacity></ScrollView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },
  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 27, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 11, marginTop: 6, marginBottom: 18 },

  emptyCard: {
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xxl,
    padding: 34,
    marginTop: 10,
  },
  emptyTitle: { color: "#ffffff", fontSize: 17, fontFamily: "Sora_500Medium" },
  emptyHint: { color: "#888", fontSize: 11, textAlign: "center", lineHeight: 18, maxWidth: 280 },
  primaryBtn: {
    backgroundColor: "#ffffff", borderRadius: 999,
    paddingVertical: 15, paddingHorizontal: 26, marginTop: 8,
  },
  primaryBtnText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.6 },
  joinBtn: {
    borderWidth: 1, borderColor: "rgba(125,92,255,0.4)",
    borderRadius: 999, paddingVertical: 15, paddingHorizontal: 26,
    backgroundColor: "rgba(125,92,255,0.12)",
  },
  joinBtnText: { color: "#c4b5fd", fontFamily: "JetBrainsMono_400Regular", fontSize: 10, letterSpacing: 1.4 },

  inviteCard: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "rgba(125,92,255,0.12)",
    borderWidth: 1, borderColor: "rgba(125,92,255,0.35)",
    borderRadius: radii.xl, padding: 16, marginBottom: 13,
  },
  inviteLabel: { color: "#a78bfa", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  inviteCode: { color: "#ffffff", fontSize: 24, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 4, marginTop: 4 },
  copyBtn: { backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 11, paddingHorizontal: 18 },
  copyBtnText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 10, letterSpacing: 1.5 },

  budgetCard: {
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 16, marginBottom: 16,
  },
  budgetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  budgetLabel: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  budgetPercent: { color: "#a78bfa", fontSize: 12, fontFamily: "Sora_600SemiBold" },
  budgetAmount: { color: "#ffffff", fontSize: 16, fontFamily: "Sora_600SemiBold", marginBottom: 10 },
  budgetOf: { color: "#888", fontSize: 12, fontFamily: "Sora_400Regular" },
  progressTrack: { height: 9, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#7d5cff", borderRadius: 5 },

  sectionLabel: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8, marginBottom: 10 },
  memberRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)",
  },
  memberAvatar: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center", justifyContent: "center",
  },
  memberInitial: { color: "#ffffff", fontSize: 15, fontFamily: "Sora_500Medium" },
  memberInfo: { flex: 1, gap: 2 },
  memberName: { color: "#eeeeee", fontSize: 12, fontFamily: "Sora_500Medium" },
  memberRole: { color: "#a78bfa", fontSize: 9, fontFamily: "Sora_400Regular", textTransform: "uppercase", letterSpacing: 1 },
  memberSpend: { color: "#ffffff", fontSize: 11, fontFamily: "Sora_600SemiBold" },

  leaveBtn: {
    borderWidth: 1, borderColor: "rgba(248,113,113,0.3)", borderRadius: 14,
    paddingVertical: 14, alignItems: "center",
    backgroundColor: "rgba(248,113,113,0.08)", marginTop: 20,
  },
  leaveBtnText: { color: "#fb7185", fontFamily: "JetBrainsMono_400Regular", fontSize: 11, letterSpacing: 1.6 },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    padding: 20, paddingBottom: 36,
  },
  modalHandle: {
    width: 44, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center", marginBottom: 16,
  },
  modalTitle: { color: "#ffffff", fontSize: 19, fontFamily: "Sora_500Medium", marginBottom: 4 },
  inputLabel: {
    color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8, marginTop: 12, marginBottom: 6,
  },
  modalInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12, color: "#ffffff", fontSize: 14,
    fontFamily: "Sora_400Regular",
    paddingHorizontal: 14, paddingVertical: 12,
  },
  saveBtn: {
    backgroundColor: "#ffffff", borderRadius: 999,
    paddingVertical: 16, alignItems: "center", marginTop: 18,
  },
  saveBtnText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.6 },
});
