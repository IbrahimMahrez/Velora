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
  Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import api, { apiUpload } from "../api";
import { formatMoney } from "../utils/money";
import { t } from "../i18n/strings";
import { colors, radii } from "../theme";
import { EmptyState } from "../components/ui";
import DateField from "../components/DateField";
import Svg, { Path } from "react-native-svg";

const BILL_CATEGORIES = ["Electricity", "Water", "Internet", "Phone", "Rent", "Gas", "Other"];
const CYCLES = ["monthly", "weekly", "yearly"];

const formatDate = (d) => {
  if (!d) return "No date";
  const p = new Date(d);
  if (Number.isNaN(p.getTime())) return "No date";
  return p.toLocaleDateString("en-EG", { day: "2-digit", month: "short", year: "numeric" });
};

export default function BillsScreen() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Electricity");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState(null);
  const [billImageUri, setBillImageUri] = useState(null);

  const fetchBills = useCallback(async () => {
    try {
      const res = await api.get("/bills");
      const raw = res.data;
      const arr = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.bills)
        ? raw.bills
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setBills(arr);
    } catch (err) {
      console.error("Bills fetch error:", err.message);
      setBills([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBills();
  };

  const totalBills = bills.reduce((s, b) => s + (Number(b.amount) || 0), 0);
  const pending = bills.filter((b) => b.status !== "paid").length;
  const paid = bills.filter((b) => b.status === "paid").length;

  const openAdd = () => {
    setTitle("");
    setAmount("");
    setCategory("Electricity");
    setBillingCycle("monthly");
    setDueDate("");
    setScanning(false);
    setScanMsg(null);
    setBillImageUri(null);
    setModalOpen(true);
  };

  // AI receipt scan: pick an image, upload, auto-fill the form
  const scanReceipt = async () => {
    setScanMsg(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      const useCamera = permission.granted;

      // Ask user: camera or gallery
      const source = await new Promise((resolve) => {
        Alert.alert("Scan receipt", "Choose how to capture the receipt", [
          {
            text: "Camera",
            onPress: async () => {
              if (!useCamera) {
                Alert.alert("Permission", "Camera permission is required.");
                resolve(null);
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ["images"],
                quality: 0.6,
                base64: false,
                allowsEditing: false,
              });
              resolve(result.canceled ? null : result.assets[0]);
            },
          },
          {
            text: "Gallery",
            onPress: async () => {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                quality: 0.6,
                base64: false,
                allowsEditing: false,
              });
              resolve(result.canceled ? null : result.assets[0]);
            },
          },
          { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
        ]);
      });

      if (!source) return;

      // Normalize to a small JPEG and encode as base64 so the
      // server can read it even if multipart upload is flaky.
      let base64Payload = null;
      let preparedUri = source.uri;
      try {
        const manipulated = await ImageManipulator.manipulateAsync(
          source.uri,
          [{ resize: { width: 1280 } }],
          {
            compress: 0.5,
            format: ImageManipulator.SaveFormat.JPEG,
            base64: true,
          }
        );
        if (manipulated?.uri) preparedUri = manipulated.uri;
        if (manipulated?.base64) {
          base64Payload = `data:image/jpeg;base64,${manipulated.base64}`;
        }
      } catch (err) {
        console.warn("ImageManipulator failed, using original:", err?.message);
      }

      setScanning(true);
      setBillImageUri(preparedUri);

      let response;
      if (base64Payload) {
        // Preferred: JSON base64 route — immune to multipart/boundary issues
        response = await api.post("/ai/scan-receipt-json", {
          image: base64Payload,
        });
      } else {
        // Fallback: raw base64 from the asset if manipulator failed
        const formData = new FormData();
        formData.append("image", {
          uri: preparedUri,
          name: "receipt.jpg",
          type: "image/jpeg",
        });
        response = await apiUpload("/ai/scan-receipt", formData);
      }

      const receipt = response?.data?.receipt;
      if (!receipt) {
        setScanMsg({ type: "error", text: "Couldn't read the receipt. Fill the form manually." });
        return;
      }

      if (receipt.title) setTitle(receipt.title);
      if (receipt.amount !== null && receipt.amount !== undefined && Number.isFinite(Number(receipt.amount))) {
        setAmount(String(receipt.amount));
      }
      if (receipt.category) {
        const match = BILL_CATEGORIES.find(
          (c) => c.toLowerCase() === String(receipt.category).toLowerCase()
        );
        if (match) setCategory(match);
      }
      if (receipt.date) {
        const parsed = new Date(receipt.date);
        if (!Number.isNaN(parsed.getTime())) {
          setDueDate(parsed.toISOString().split("T")[0]);
        }
      }

      setScanMsg({ type: "success", text: "Receipt scanned. Review and save." });
    } catch (err) {
      const serverMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error?.message ||
        err?.message ||
        "Scan failed.";
      setScanMsg({
        type: "error",
        text: `Scan failed: ${serverMsg}`,
      });
      console.error("Scan error:", err);
    } finally {
      setScanning(false);
    }
  };

  const saveBill = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Please enter a bill title.");
      return;
    }
    const parsed = Number(amount);
    if (!parsed || parsed < 1) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    if (!dueDate) {
      Alert.alert("Validation", "Please select a due date.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/bills", {
        title: title.trim(),
        amount: parsed,
        category,
        billingCycle,
        dueDate: new Date(dueDate).toISOString(),
      });
      setModalOpen(false);
      fetchBills();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || err.response?.data?.error || "Unable to save.");
    } finally {
      setSaving(false);
    }
  };

  const deleteBill = (item) => {
    Alert.alert("Delete bill?", `This will permanently remove "${item.title}".`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api.delete(`/bills/${item._id}`);
            fetchBills();
          } catch (err) {
            Alert.alert("Error", "Unable to delete.");
          }
        },
      },
    ]);
  };

  const filtered = bills.filter((b) => {
    if (filter === "all") return true;
    return b.status === filter;
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading bills...</Text>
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
            <Text style={styles.pageTitle}>{t("billsTitle")}</Text>
            <Text style={styles.subtitle}>{t("billsSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>TOTAL</Text>
            <Text style={styles.summaryValue}>{formatMoney(totalBills)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>PENDING</Text>
            <Text style={styles.summaryValue}>{pending}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>PAID</Text>
            <Text style={styles.summaryValue}>{paid}</Text>
          </View>
        </View>

        <View style={styles.chipsRow}>
          {[
            { key: "all", label: "All" },
            { key: "pending", label: "Pending" },
            { key: "paid", label: "Paid" },
            { key: "overdue", label: "Overdue" },
          ].map((item) => {
            const active = filter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilter(item.key)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {filtered.length === 0 ? (
          <EmptyState
            title={t("billsNoBills")}
            hint={t("billsEmptyHint")}
            actionLabel={t("billsAddFirst")}
            onAction={openAdd}
            icon={
              <Svg width={44} height={44} viewBox="0 0 24 24" fill="none">
                <Path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" stroke="#555" strokeWidth={1.6} strokeLinejoin="round" />
                <Path d="M9 8h6M9 12h6" stroke="#555" strokeWidth={1.6} strokeLinecap="round" />
              </Svg>
            }
          />
        ) : (
          filtered.map((item) => (
            <View key={item._id || item.id} style={styles.row}>
              <View style={styles.rowIcon}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" stroke="#fb923c" strokeWidth={1.8} strokeLinejoin="round" />
                  <Path d="M9 8h6M9 12h6" stroke="#fb923c" strokeWidth={1.8} strokeLinecap="round" />
                </Svg>
              </View>
              <View style={styles.rowInfo}>
                <Text numberOfLines={1} style={styles.rowName}>{item.title}</Text>
                <Text style={styles.rowSub}>
                  {item.category} · {item.billingCycle} · due {formatDate(item.dueDate)}
                </Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusBadge, item.status === "paid" && styles.statusPaid, item.status === "overdue" && styles.statusOverdue]}>
                    <Text style={[styles.statusText, item.status === "paid" && styles.statusTextPaid, item.status === "overdue" && styles.statusTextOverdue]}>
                      {(item.status || "pending").toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.rowPrice}>{formatMoney(item.amount)}</Text>
                <TouchableOpacity onPress={() => deleteBill(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                    <Path d="M6 7h12M9 7V4h6v3M7 7l1.5 13a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L17 7" stroke="#f87171" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Bill</Text>

            {/* Scan Receipt with AI */}
            <View style={styles.scanCard}>
              {billImageUri ? (
                <Image source={{ uri: billImageUri }} style={styles.scanPreview} resizeMode="cover" />
              ) : (
                <View style={styles.scanIconWrap}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                    <Path d="M3 7V4h4M17 4h4v3M3 17v3h4M17 20h4v-3" stroke="#a78bfa" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                    <Path d="M3 12h18" stroke="#a78bfa" strokeWidth={1.8} strokeLinecap="round" />
                  </Svg>
                </View>
              )}
              <View style={styles.scanRight}>
                <Text style={styles.scanTitle}>{billImageUri ? "Receipt attached" : "SCAN RECEIPT"}</Text>
                <Text style={styles.scanHint}>
                  {billImageUri ? "AI will fill the form from this image" : "Take a photo or pick one — AI fills the form"}
                </Text>
                <TouchableOpacity
                  style={styles.scanBtn}
                  onPress={scanReceipt}
                  disabled={scanning}
                  activeOpacity={0.75}
                >
                  {scanning ? (
                    <ActivityIndicator size="small" color="#050505" />
                  ) : (
                    <Text style={styles.scanBtnText}>{billImageUri ? "SCAN AGAIN" : "SCAN WITH AI"}</Text>
                  )}
                </TouchableOpacity>
                {scanMsg ? (
                  <Text style={scanMsg.type === "success" ? styles.scanMsgSuccess : styles.scanMsgError}>
                    {scanMsg.text}
                  </Text>
                ) : null}
              </View>
            </View>

            <Text style={styles.inputLabel}>Bill title</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Electricity Bill"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Amount</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 450"
              placeholderTextColor="#666"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.modalChips}>
              {BILL_CATEGORIES.map((c) => (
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
                  style={[styles.modalChip, billingCycle === c && styles.modalChipActive]}
                  onPress={() => setBillingCycle(c)}
                >
                  <Text style={[styles.modalChipText, billingCycle === c && styles.modalChipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <DateField
              label="Due date"
              value={dueDate}
              onChange={setDueDate}
              placeholder="Select due date"
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveBill} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : "CREATE BILL"}</Text>
            </TouchableOpacity></ScrollView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ScanIcon: {},
  scanCard: {
    backgroundColor: "rgba(124,58,237,0.12)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.35)",
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    gap: 12,
    marginBottom: 4,
    alignItems: "center",
  },
  scanIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 14,
    backgroundColor: "rgba(167,139,250,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  scanPreview: {
    width: 62,
    height: 62,
    borderRadius: 14,
  },
  scanRight: { flex: 1, gap: 6 },
  scanTitle: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: "Sora_600SemiBold",
    letterSpacing: 0.6,
  },
  scanHint: {
    color: "#a78bfa",
    fontSize: 8,
    fontFamily: "Sora_400Regular",
    lineHeight: 14,
  },
  scanBtn: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 2,
  },
  scanBtnText: {
    color: "#050505",
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 8,
    letterSpacing: 1.2,
  },
  scanMsgSuccess: {
    color: "#34d399",
    fontSize: 9,
    fontFamily: "Sora_400Regular",
    marginTop: 2,
  },
  scanMsgError: {
    color: "#fb7185",
    fontSize: 9,
    fontFamily: "Sora_400Regular",
    marginTop: 2,
  },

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
  summaryValue: { color: "#ffffff", fontSize: 16, fontFamily: "Sora_600SemiBold", letterSpacing: -0.4 },

  chipsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9,
  },
  chipActive: { backgroundColor: "rgba(125,92,255,0.2)", borderColor: "rgba(125,92,255,0.5)" },
  chipText: { color: "#aaa", fontSize: 10, fontFamily: "Sora_400Regular" },
  chipTextActive: { color: "#c4b5fd" },

  row: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 13, borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  rowIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: "rgba(234,88,12,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  rowInfo: { flex: 1, minWidth: 0, gap: 4 },
  rowName: { color: "#eeeeee", fontSize: 12, fontFamily: "Sora_500Medium" },
  rowSub: { color: "#888", fontSize: 9, fontFamily: "Sora_400Regular" },
  statusRow: { flexDirection: "row", marginTop: 2 },
  statusBadge: {
    backgroundColor: "rgba(234,88,12,0.18)",
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  statusPaid: { backgroundColor: "rgba(16,185,129,0.18)" },
  statusOverdue: { backgroundColor: "rgba(225,29,72,0.18)" },
  statusText: { color: "#fb923c", fontSize: 8, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1 },
  statusTextPaid: { color: "#34d399" },
  statusTextOverdue: { color: "#fb7185" },
  rowRight: { alignItems: "flex-end", gap: 8 },
  rowPrice: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_600SemiBold" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    padding: 20, paddingBottom: 36, maxHeight: "88%",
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
