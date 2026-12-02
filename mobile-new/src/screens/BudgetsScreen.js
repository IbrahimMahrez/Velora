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
import Svg, { Path } from "react-native-svg";

const EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Other",
];
const CATEGORY_COLORS = {
  Food: "#fb923c",
  Transport: "#60a5fa",
  Shopping: "#a78bfa",
  Entertainment: "#f472b6",
  Health: "#34d399",
  Education: "#facc15",
  Other: "#9ca3af",
};

export default function BudgetsScreen() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState("Food");
  const [monthlyLimit, setMonthlyLimit] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchBudgets = useCallback(async () => {
    try {
      const res = await api.get("/budgets");
      const arr = Array.isArray(res.data?.budgets)
        ? res.data.budgets
        : Array.isArray(res.data)
        ? res.data
        : [];
      setBudgets(arr);
    } catch (err) {
      console.error("Budgets fetch error:", err.message);
      setBudgets([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBudgets();
  };

  const totalBudgeted = budgets.reduce((s, b) => s + (Number(b.monthlyLimit) || 0), 0);
  const totalSpent = budgets.reduce((s, b) => s + (Number(b.spent) || 0), 0);

  const openAdd = () => {
    setCategory("Food");
    setMonthlyLimit("");
    setModalOpen(true);
  };

  const saveBudget = async () => {
    const limit = Number(monthlyLimit);
    if (!limit || limit < 1) {
      Alert.alert("Validation", "Please enter a valid monthly limit.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/budgets", { category, monthlyLimit: limit });
      setModalOpen(false);
      fetchBudgets();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to save budget.");
    } finally {
      setSaving(false);
    }
  };

  const deleteBudget = (item) => {
    Alert.alert(
      "Delete budget?",
      `This will remove your budget for "${item.category}".`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/budgets/${item._id}`);
              fetchBudgets();
            } catch (err) {
              Alert.alert("Error", "Unable to delete.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading budgets...</Text>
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
            <Text style={styles.eyebrow}>{t("expensesEyebrow")}</Text>
            <Text style={styles.pageTitle}>Budgets</Text>
            <Text style={styles.subtitle}>{t("budgetsSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("budgetsTotalBudgeted")}</Text>
            <Text style={styles.summaryValue}>{formatMoney(totalBudgeted)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("budgetsTotalSpent")}</Text>
            <Text style={styles.summaryValue}>{formatMoney(totalSpent)}</Text>
          </View>
        </View>

        {budgets.length === 0 ? (
          <EmptyState
            title={t("budgetsNoBudgets")}
            hint={t("budgetsEmptyHint")}
            actionLabel={t("budgetsAddFirst")}
            onAction={openAdd}
            icon={
              <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
                <Path d="M14 5a7 7 0 0 1 7 7v6h2v4h-2a6 6 0 0 1-1.6 3H15a6 6 0 0 1-1-3h-3a6 6 0 0 1-1 3H6.6A6.5 6.5 0 0 1 5 18H3v-4h2v-2a7 7 0 0 1 9-7z" stroke="#555" strokeWidth={1.4} />
              </Svg>
            }
          />
        ) : (
          budgets.map((item) => {
            const percent = Math.min(100, Number(item.percent) || 0);
            const over = percent >= 100;
            const near = percent >= 80 && percent < 100;
            return (
              <View key={item._id} style={styles.budgetCard}>
                <View style={styles.budgetHeader}>
                  <View style={styles.budgetTitleRow}>
                    <View
                      style={[
                        styles.budgetDot,
                        { backgroundColor: CATEGORY_COLORS[item.category] || "#9ca3af" },
                      ]}
                    />
                    <Text style={styles.budgetCategory}>{item.category}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => deleteBudget(item)}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                      <Path d="M6 7h12M9 7V4h6v3M7 7l1.5 13a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L17 7" stroke="#f87171" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                <Text style={styles.budgetSpent}>
                  <Text style={styles.budgetSpentStrong}>{formatMoney(item.spent)}</Text>
                  {"  "}spent of {formatMoney(item.monthlyLimit)}
                </Text>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${percent}%` },
                      over && styles.progressFillOver,
                      near && styles.progressFillNear,
                    ]}
                  />
                </View>

                <Text style={[styles.budgetPercent, over && styles.budgetPercentOver, near && styles.budgetPercentNear]}>
                  {percent}% used{over ? " — over budget!" : ""}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Budget</Text>

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.modalChips}>
              {EXPENSE_CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.modalChip, category === c && styles.modalChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.modalChipText, category === c && styles.modalChipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Monthly limit</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 3000"
              placeholderTextColor="#666"
              value={monthlyLimit}
              onChangeText={setMonthlyLimit}
              keyboardType="decimal-pad"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveBudget} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : "CREATE BUDGET"}</Text>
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
  pageTitle: { color: "#ffffff", fontSize: 27, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 4 },
  addPill: { backgroundColor: "#fff", borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18 },
  addPillText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.5 },

  summaryCard: {
    flexDirection: "row", backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 18, marginBottom: 14,
  },
  summaryCol: { flex: 1, alignItems: "center", gap: 6 },
  summaryDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.09)", marginVertical: 4 },
  summaryLabel: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  summaryValue: { color: "#ffffff", fontSize: 16, fontFamily: "Sora_600SemiBold", letterSpacing: -0.4 },

  budgetCard: {
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 16, marginBottom: 12,
  },
  budgetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  budgetTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  budgetDot: { width: 10, height: 10, borderRadius: 5 },
  budgetCategory: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_500Medium" },
  budgetSpent: { color: "#bbbbbb", fontSize: 11, fontFamily: "Sora_400Regular", marginBottom: 10 },
  budgetSpentStrong: { color: "#ffffff", fontFamily: "Sora_600SemiBold" },
  progressTrack: {
    height: 9, borderRadius: 5,
    backgroundColor: "rgba(255,255,255,0.08)",
    overflow: "hidden", marginBottom: 8,
  },
  progressFill: { height: "100%", backgroundColor: "#60a5fa", borderRadius: 5 },
  progressFillNear: { backgroundColor: "#fbbf24" },
  progressFillOver: { backgroundColor: "#f87171" },
  budgetPercent: { color: "#999999", fontSize: 9, fontFamily: "Sora_400Regular" },
  budgetPercentNear: { color: "#fbbf24" },
  budgetPercentOver: { color: "#fb7185" },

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
  modalChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  modalChip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8,
  },
  modalChipActive: { backgroundColor: "rgba(125,92,255,0.22)", borderColor: "rgba(125,92,255,0.5)" },
  modalChipText: { color: "#aaaaaa", fontSize: 9, fontFamily: "Sora_400Regular" },
  modalChipTextActive: { color: "#c4b5fd" },
  saveBtn: {
    backgroundColor: "#ffffff", borderRadius: 999,
    paddingVertical: 16, alignItems: "center", marginTop: 18,
  },
  saveBtnText: {
    color: "#050505", fontFamily: "JetBrainsMono_500Medium",
    fontSize: 11, letterSpacing: 1.6,
  },
});
