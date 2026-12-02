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
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { colors, radii } from "../theme";
import { EmptyState } from "../components/ui";
import DateField from "../components/DateField";
import Svg, { Path, Circle } from "react-native-svg";

export default function SavingGoalsScreen() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [contributeOpen, setContributeOpen] = useState(null);
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [contributeAmount, setContributeAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchGoals = useCallback(async () => {
    try {
      const res = await api.get("/goal");
      const raw = res.data;
      const arr = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.savingGoals)
        ? raw.savingGoals
        : Array.isArray(raw?.goals)
        ? raw.goals
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setGoals(arr);
    } catch (err) {
      console.error("Goals fetch error:", err.message);
      setGoals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGoals();
  };

  const openAdd = () => {
    setTitle("");
    setTargetAmount("");
    setCurrentAmount("");
    setDeadline("");
    setModalOpen(true);
  };

  const saveGoal = async () => {
    if (!title.trim() || title.trim().length < 3) {
      Alert.alert("Validation", "Please enter a goal title (min 3 characters).");
      return;
    }
    const target = Number(targetAmount);
    if (!target || target < 1) {
      Alert.alert("Validation", "Please enter a valid target amount.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/goal", {
        title: title.trim(),
        targetAmount: target,
        currentAmount: Number(currentAmount) || 0,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
      });
      setModalOpen(false);
      fetchGoals();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || err.response?.data?.error || "Unable to save.");
    } finally {
      setSaving(false);
    }
  };

  const contribute = async () => {
    const amount = Number(contributeAmount);
    if (!amount || amount < 1) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/goal/${contributeOpen._id}/contribute`, { amount });
      setContributeOpen(null);
      setContributeAmount("");
      fetchGoals();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to add contribution.");
    } finally {
      setSaving(false);
    }
  };

  const deleteGoal = (item) => {
    Alert.alert("Delete goal?", `This will permanently remove "${item.title}".`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/goal/${item._id}`);
            fetchGoals();
          } catch (err) {
            Alert.alert("Error", "Unable to delete.");
          }
        },
      },
    ]);
  };

  const totalSaved = goals.reduce((sum, g) => sum + (Number(g.currentAmount) || 0), 0);
  const completed = goals.filter(
    (g) => (Number(g.currentAmount) || 0) >= (Number(g.targetAmount) || 0)
  ).length;

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading your goals...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7d5cff" />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>{t("goalsEyebrow")}</Text>
            <Text style={styles.pageTitle}>{t("goalsTitle")}</Text>
            <Text style={styles.subtitle}>{t("goalsSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("goalsTotalSaved")}</Text>
            <Text style={styles.summaryValue}>{formatMoney(totalSaved)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>ACTIVE</Text>
            <Text style={styles.summaryValue}>{goals.length - completed}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>DONE</Text>
            <Text style={styles.summaryValue}>{completed}</Text>
          </View>
        </View>

        {goals.length === 0 ? (
          <EmptyState
            title={t("goalsNoGoals")}
            hint={t("goalsEmptyHint")}
            actionLabel="Create a goal"
            onAction={openAdd}
            icon={
              <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
                <Path d="M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" stroke="#555" strokeWidth={1.6} />
              </Svg>
            }
          />
        ) : (
          goals.map((item) => {
            const target = Number(item.targetAmount) || 0;
            const current = Number(item.currentAmount) || 0;
            const progress = target > 0 ? Math.min(current / target, 1) : 0;
            const isDone = progress >= 1;
            return (
              <View key={item._id || item.id} style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <Text numberOfLines={1} style={styles.goalTitle}>{item.title}</Text>
                  <TouchableOpacity onPress={() => deleteGoal(item)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                      <Path d="M6 7h12M9 7V4h6v3M7 7l1.5 13a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L17 7" stroke="#f87171" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                <View style={styles.progressRow}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${progress * 100}%` },
                        isDone && styles.progressFillDone,
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
                </View>

                <View style={styles.goalFooter}>
                  <View>
                    <Text style={styles.goalMoney}>{formatMoney(current)}</Text>
                    <Text style={styles.goalOf}>of {formatMoney(target)}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.contributeBtn}
                    onPress={() => {
                      setContributeOpen(item);
                      setContributeAmount("");
                    }}
                  >
                    <Text style={styles.contributeBtnText}>+ Add</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Add Goal Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Create a saving goal</Text>

            <Text style={styles.inputLabel}>Goal title</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. New Laptop"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Target amount</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 30000"
              placeholderTextColor="#666"
              value={targetAmount}
              onChangeText={setTargetAmount}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Current amount (optional)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 5000"
              placeholderTextColor="#666"
              value={currentAmount}
              onChangeText={setCurrentAmount}
              keyboardType="decimal-pad"
            />

            <DateField
              label="Deadline (optional)"
              value={deadline}
              onChange={setDeadline}
              placeholder="Select deadline"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveGoal} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : "CREATE GOAL"}</Text>
            </TouchableOpacity></ScrollView>
        </Pressable>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={!!contributeOpen} animationType="fade" transparent onRequestClose={() => setContributeOpen(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setContributeOpen(null)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add to {contributeOpen?.title}</Text>
            <Text style={styles.inputLabel}>{t("goalsAmountToAdd")}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 500"
              placeholderTextColor="#666"
              value={contributeAmount}
              onChangeText={setContributeAmount}
              keyboardType="decimal-pad"
              autoFocus
            />
            <TouchableOpacity style={styles.saveBtn} onPress={contribute} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : t("goalsAddContribution")}</Text>
            </TouchableOpacity></ScrollView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },
  headerRow: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "flex-start", marginBottom: 16, marginTop: 4,
  },
  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 26, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 4 },
  addPill: { backgroundColor: "#fff", borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18 },
  addPillText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.5 },

  summaryCard: {
    flexDirection: "row", backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 16, marginBottom: 14,
  },
  summaryCol: { flex: 1, alignItems: "center", gap: 6 },
  summaryDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.09)", marginVertical: 4 },
  summaryLabel: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.4 },
  summaryValue: { color: "#ffffff", fontSize: 15, fontFamily: "Sora_600SemiBold", letterSpacing: -0.4 },

  goalCard: {
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 16, marginBottom: 12,
  },
  goalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  goalTitle: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_500Medium", flex: 1, marginRight: 10 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  progressTrack: {
    flex: 1, height: 8, borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#7d5cff", borderRadius: 4 },
  progressFillDone: { backgroundColor: "#10b981" },
  progressText: { color: "#a78bfa", fontSize: 11, fontFamily: "Sora_600SemiBold", width: 36, textAlign: "right" },
  goalFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalMoney: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_600SemiBold" },
  goalOf: { color: "#777", fontSize: 9, fontFamily: "Sora_400Regular", marginTop: 2 },
  contributeBtn: {
    backgroundColor: "rgba(125,92,255,0.18)",
    borderWidth: 1, borderColor: "rgba(125,92,255,0.4)",
    borderRadius: 999, paddingVertical: 9, paddingHorizontal: 18,
  },
  contributeBtnText: { color: "#c4b5fd", fontFamily: "Sora_500Medium", fontSize: 11 },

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
    letterSpacing: 1.8, marginTop: 14, marginBottom: 6,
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
  saveBtnText: {
    color: "#050505", fontFamily: "JetBrainsMono_500Medium",
    fontSize: 11, letterSpacing: 1.6,
  },
});
