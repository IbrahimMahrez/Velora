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
import { colors, radii } from "../theme";
import { EmptyState } from "../components/ui";
import DateField from "../components/DateField";
import { formatMoney } from "../utils/money";
import Svg, { Path } from "react-native-svg";

const formatDate = (d) => {
  if (!d) return "No date";
  const p = new Date(d);
  if (Number.isNaN(p.getTime())) return "No date";
  return p.toLocaleDateString("en-EG", { day: "2-digit", month: "short", year: "numeric" });
};

export default function InstallmentsScreen() {
  const [installments, setInstallments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [productName, setProductName] = useState("");
  const [totalPrice, setTotalPrice] = useState("");
  const [monthlyPayment, setMonthlyPayment] = useState("");
  const [totalMonths, setTotalMonths] = useState("");
  const [paidMonths, setPaidMonths] = useState("");
  const [startDate, setStartDate] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchInstallments = useCallback(async () => {
    try {
      const res = await api.get("/installments");
      const raw = res.data;
      const arr = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.installments)
        ? raw.installments
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setInstallments(arr);
    } catch (err) {
      console.error("Installments fetch error:", err.message);
      setInstallments([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInstallments();
  }, [fetchInstallments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchInstallments();
  };

  const remainingBalance = installments.reduce(
    (sum, i) => sum + (Number(i.remainingAmount) || 0),
    0
  );
  const active = installments.filter((i) => i.status !== "completed").length;

  const openAdd = () => {
    setProductName("");
    setTotalPrice("");
    setMonthlyPayment("");
    setTotalMonths("");
    setPaidMonths("");
    setStartDate("");
    setModalOpen(true);
  };

  const saveInstallment = async () => {
    if (!productName.trim() || productName.trim().length < 3) {
      Alert.alert("Validation", "Please enter a product name (min 3 characters).");
      return;
    }
    const total = Number(totalPrice);
    const monthly = Number(monthlyPayment);
    const months = Number(totalMonths);
    if (!total || total < 1) return Alert.alert("Validation", "Please enter a valid total price.");
    if (!monthly || monthly < 1) return Alert.alert("Validation", "Please enter a valid monthly payment.");
    if (!months || months < 1) return Alert.alert("Validation", "Please enter total months.");
    if (!startDate) return Alert.alert("Validation", "Please select a start date.");

    setSaving(true);
    try {
      await api.post("/installments", {
        productName: productName.trim(),
        totalPrice: total,
        monthlyPayment: monthly,
        totalMonths: months,
        paidMonths: Number(paidMonths) || 0,
        startDate: new Date(startDate).toISOString(),
        nextPaymentDate: new Date(startDate).toISOString(),
      });
      setModalOpen(false);
      fetchInstallments();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || err.response?.data?.error || "Unable to save.");
    } finally {
      setSaving(false);
    }
  };

  const deleteInstallment = (item) => {
    Alert.alert(
      "Delete installment?",
      `This will permanently remove "${item.productName}".`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/installments/${item._id}`);
              fetchInstallments();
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
          <Text style={styles.loadingText}>Loading installments...</Text>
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
            <Text style={styles.eyebrow}>{t("instEyebrow")}</Text>
            <Text style={styles.pageTitle}>{t("instTitle")}</Text>
            <Text style={styles.subtitle}>{t("instSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("instRemaining")}</Text>
            <Text style={styles.summaryValue}>{formatMoney(remainingBalance)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("instActivePlans")}</Text>
            <Text style={styles.summaryValue}>{active}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("instTotalPlans")}</Text>
            <Text style={styles.summaryValue}>{installments.length}</Text>
          </View>
        </View>

        {installments.length === 0 ? (
          <EmptyState
            title={t("instNoPlans")}
            hint={t("instEmptyHint")}
            actionLabel={t("instAddFirst")}
            onAction={openAdd}
            icon={
              <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
                <Path d="M4 6h16v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6zM8 3v4M16 3v4M4 10h16" stroke="#555" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            }
          />
        ) : (
          installments.map((item) => {
            const months = Number(item.totalMonths) || 1;
            const paid = Number(item.paidMonths) || 0;
            const remaining = Number(item.remainingAmount) || 0;
            const progress = Math.min(100, Math.round((paid / months) * 100));
            const isDone = item.status === "completed" || paid >= months;
            return (
              <View key={item._id || item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text numberOfLines={1} style={styles.cardName}>{item.productName}</Text>
                  <View style={[styles.badge, isDone && styles.badgeDone]}>
                    <Text style={[styles.badgeText, isDone && styles.badgeTextDone]}>
                      {isDone ? "COMPLETED" : "ACTIVE"}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardCol}>
                    <Text style={styles.cardColLabel}>{t("instRemaining")}</Text>
                    <Text style={styles.cardColValue}>{formatMoney(remaining)}</Text>
                  </View>
                  <View style={styles.cardCol}>
                    <Text style={styles.cardColLabel}>MONTHLY</Text>
                    <Text style={styles.cardColValue}>{formatMoney(item.monthlyPayment)}</Text>
                  </View>
                </View>

                <View style={styles.progressRow}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[styles.progressFill, { width: `${progress}%` }, isDone && styles.progressFillDone]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {paid}/{months} months
                  </Text>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.cardDate}>Next: {formatDate(item.nextPaymentDate)}</Text>
                  <TouchableOpacity
                    onPress={() => deleteInstallment(item)}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                      <Path d="M6 7h12M9 7V4h6v3M7 7l1.5 13a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L17 7" stroke="#f87171" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Installment</Text>

            <Text style={styles.inputLabel}>Product / Purchase</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. iPhone 16 Pro"
              placeholderTextColor="#666"
              value={productName}
              onChangeText={setProductName}
            />

            <Text style={styles.inputLabel}>Total price</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 45000"
              placeholderTextColor="#666"
              value={totalPrice}
              onChangeText={setTotalPrice}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Monthly payment</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 3750"
              placeholderTextColor="#666"
              value={monthlyPayment}
              onChangeText={setMonthlyPayment}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Total months</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 12"
              placeholderTextColor="#666"
              value={totalMonths}
              onChangeText={setTotalMonths}
              keyboardType="number-pad"
            />

            <Text style={styles.inputLabel}>Paid months (optional)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 2"
              placeholderTextColor="#666"
              value={paidMonths}
              onChangeText={setPaidMonths}
              keyboardType="number-pad"
            />

            <DateField
              label="Start date"
              value={startDate}
              onChange={setStartDate}
              placeholder="Select start date"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveInstallment} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : "CREATE INSTALLMENT"}</Text>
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
  summaryLabel: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  summaryValue: { color: "#ffffff", fontSize: 15, fontFamily: "Sora_600SemiBold", letterSpacing: -0.4 },

  card: {
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 16, marginBottom: 12,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10 },
  cardName: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_500Medium", flex: 1 },
  badge: {
    backgroundColor: "rgba(124,58,237,0.25)",
    borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4,
  },
  badgeDone: { backgroundColor: "rgba(16,185,129,0.2)" },
  badgeText: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1 },
  badgeTextDone: { color: "#34d399" },
  cardBody: { flexDirection: "row", gap: 20, marginBottom: 12 },
  cardCol: { gap: 4 },
  cardColLabel: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.4 },
  cardColValue: { color: "#eeeeee", fontSize: 14, fontFamily: "Sora_600SemiBold" },

  progressRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  progressTrack: {
    flex: 1, height: 8, borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#7c3aed", borderRadius: 4 },
  progressFillDone: { backgroundColor: "#10b981" },
  progressText: { color: "#a78bfa", fontSize: 9, fontFamily: "Sora_500Medium", width: 72 },

  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardDate: { color: "#888", fontSize: 9, fontFamily: "Sora_400Regular" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    padding: 20, paddingBottom: 36, maxHeight: "90%",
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
    paddingHorizontal: 14, paddingVertical: 11,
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
