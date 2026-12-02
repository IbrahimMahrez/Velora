import { useCallback, useEffect, useMemo, useState } from "react";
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
import Svg, { Path } from "react-native-svg";

const SUB_CATEGORIES = ["Streaming", "Music", "Gaming", "Software", "Fitness", "Education", "Other"];
const CYCLES = ["monthly", "yearly", "weekly"];

const daysUntil = (date) => {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const diff = Math.ceil((d - new Date()) / 86400000);
  return diff;
};

export default function SubscriptionsScreen() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Streaming");
  const [renewalCycle, setRenewalCycle] = useState("monthly");
  const [renewalDate, setRenewalDate] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchSubs = useCallback(async () => {
    try {
      const res = await api.get("/subscription");
      const raw = res.data;
      const arr = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.subscriptions)
        ? raw.subscriptions
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setSubs(arr);
    } catch (err) {
      console.error("Subscriptions fetch error:", err.message);
      setSubs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSubs();
  }, [fetchSubs]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSubs();
  };

  const monthlyCost = useMemo(() => {
    return subs.reduce((sum, s) => {
      const p = Number(s.price) || 0;
      if (s.renewalCycle === "yearly") return sum + p / 12;
      if (s.renewalCycle === "weekly") return sum + p * 4.33;
      return sum + p;
    }, 0);
  }, [subs]);

  const openAdd = () => {
    setName("");
    setPrice("");
    setCategory("Streaming");
    setRenewalCycle("monthly");
    setRenewalDate("");
    setModalOpen(true);
  };

  const saveSub = async () => {
    if (!name.trim() || name.trim().length < 5) {
      Alert.alert("Validation", "Subscription name must be at least 5 characters.");
      return;
    }
    const parsed = Number(price);
    if (!parsed || parsed < 1) {
      Alert.alert("Validation", "Please enter a valid price.");
      return;
    }
    if (!renewalDate) {
      Alert.alert("Validation", "Please select a renewal date.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/subscription", {
        name: name.trim(),
        price: parsed,
        category,
        renewalCycle,
        renewalDate: new Date(renewalDate).toISOString(),
      });
      setModalOpen(false);
      fetchSubs();
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || err.response?.data?.error || "Unable to save."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteSub = (item) => {
    Alert.alert(
      "Delete subscription?",
      `This will permanently remove "${item.name}".`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/subscription/${item._id}`);
              fetchSubs();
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
          <Text style={styles.loadingText}>Loading subscriptions...</Text>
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
            <Text style={styles.eyebrow}>{t("subsEyebrow")}</Text>
            <Text style={styles.pageTitle}>{t("subsTitle")}</Text>
            <Text style={styles.subtitle}>{t("subsSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>{t("subsMonthlySpending")}</Text>
            <Text style={styles.summaryValue}>{formatMoney(monthlyCost)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>ACTIVE</Text>
            <Text style={styles.summaryValue}>{subs.length}</Text>
          </View>
        </View>

        {subs.length === 0 ? (
          <EmptyState
            title={t("subsNoSubs")}
            hint="Add Netflix, Spotify, your gym — and Velora will track every payment for you."
            actionLabel={t("subsAddFirst")}
            onAction={openAdd}
            icon={
              <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
                <Path d="M3 8h18M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" stroke="#555" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            }
          />
        ) : (
          subs.map((item) => {
            const days = daysUntil(item.renewalDate);
            return (
              <View key={item._id || item.id} style={styles.row}>
                <View style={styles.rowIcon}>
                  <Text style={styles.rowIconText}>
                    {(item.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text numberOfLines={1} style={styles.rowName}>{item.name}</Text>
                  <Text style={styles.rowSub}>
                    {item.renewalCycle} · {item.category || "Other"}
                  </Text>
                  {days !== null && (
                    <Text style={styles.rowRenew}>
                      {days < 0
                        ? `Renewal passed ${Math.abs(days)}d ago`
                        : days === 0
                        ? "Renews today"
                        : `Renews in ${days} day${days === 1 ? "" : "s"}`}
                    </Text>
                  )}
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.rowPrice}>{formatMoney(item.price)}</Text>
                  <TouchableOpacity onPress={() => deleteSub(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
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
            <Text style={styles.modalTitle}>Add Subscription</Text>

            <Text style={styles.inputLabel}>Service</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Netflix, Spotify, Adobe..."
              placeholderTextColor="#666"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.inputLabel}>Price</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 199"
              placeholderTextColor="#666"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.modalChips}>
              {SUB_CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.modalChip, category === c && styles.modalChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.modalChipText, category === c && styles.modalChipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Billing cycle</Text>
            <View style={styles.modalChips}>
              {CYCLES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.modalChip, renewalCycle === c && styles.modalChipActive]}
                  onPress={() => setRenewalCycle(c)}
                >
                  <Text style={[styles.modalChipText, renewalCycle === c && styles.modalChipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <DateField
              label="Next renewal"
              value={renewalDate}
              onChange={setRenewalDate}
              placeholder="Select renewal date"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveSub} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : "CREATE SUBSCRIPTION"}</Text>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    marginTop: 4,
  },
  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 26, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 4 },
  addPill: { backgroundColor: "#fff", borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18 },
  addPillText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.5 },

  summaryCard: {
    flexDirection: "row",
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl,
    padding: 18,
    marginBottom: 14,
    alignItems: "center",
  },
  summaryCol: { flex: 1, alignItems: "center", gap: 6 },
  summaryDivider: { width: 1, height: 44, backgroundColor: "rgba(255,255,255,0.09)" },
  summaryLabel: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  summaryValue: { color: "#ffffff", fontSize: 17, fontFamily: "Sora_600SemiBold", letterSpacing: -0.5 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(37,99,235,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconText: { color: "#93b8ff", fontSize: 17, fontFamily: "Sora_600SemiBold" },
  rowInfo: { flex: 1, minWidth: 0, gap: 4 },
  rowName: { color: "#eeeeee", fontSize: 12, fontFamily: "Sora_500Medium" },
  rowSub: { color: "#888", fontSize: 9, fontFamily: "Sora_400Regular", textTransform: "capitalize" },
  rowRenew: { color: "#60a5fa", fontSize: 8, fontFamily: "Sora_400Regular" },
  rowRight: { alignItems: "flex-end", gap: 8 },
  rowPrice: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_600SemiBold" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    padding: 20,
    paddingBottom: 36,
    maxHeight: "88%",
  },
  modalHandle: {
    width: 44, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)", alignSelf: "center", marginBottom: 16,
  },
  modalTitle: { color: "#ffffff", fontSize: 19, fontFamily: "Sora_500Medium", marginBottom: 4 },
  inputLabel: {
    color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8, marginTop: 14, marginBottom: 6,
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
  modalChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  modalChip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  modalChipActive: {
    backgroundColor: "rgba(125,92,255,0.22)",
    borderColor: "rgba(125,92,255,0.5)",
  },
  modalChipText: { color: "#aaaaaa", fontSize: 9, fontFamily: "Sora_400Regular", textTransform: "capitalize" },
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
