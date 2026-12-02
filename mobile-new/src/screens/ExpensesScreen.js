import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { colors, radii } from "../theme";
import { GlassCard, CardHeading, IconBox, EmptyState, BtnPrimary } from "../components/ui";
import Svg, { Path } from "react-native-svg";

const CATEGORIES = ["Food", "Transport", "Shopping", "Entertainment", "Health", "Education", "Other"];
const CATEGORY_COLORS = {
  Food: "#fb923c",
  Transport: "#60a5fa",
  Shopping: "#a78bfa",
  Entertainment: "#f472b6",
  Health: "#34d399",
  Education: "#facc15",
  Other: "#9ca3af",
};

const formatDate = (d) => {
  if (!d) return "No date";
  const p = new Date(d);
  if (Number.isNaN(p.getTime())) return "No date";
  return p.toLocaleDateString("en-EG", { day: "2-digit", month: "short", year: "numeric" });
};

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState("Food");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchExpenses = useCallback(async () => {
    try {
      const res = await api.get("/expenses");
      const raw = res.data;
      const arr = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.expenses)
        ? raw.expenses
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      setExpenses(arr);
    } catch (err) {
      console.error("Expenses fetch error:", err.message);
      setExpenses([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchExpenses();
  };

  const openAdd = () => {
    setEditing(null);
    setTitle("");
    setAmount("");
    setCat("Food");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setTitle(item.title || "");
    setAmount(String(item.amount ?? ""));
    setCat(item.category || "Food");
    setNotes(item.notes || "");
    setModalOpen(true);
  };

  const saveExpense = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Please enter a title.");
      return;
    }
    const parsed = Number(amount);
    if (!parsed || parsed < 1) {
      Alert.alert("Validation", "Please enter a valid amount.");
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      amount: parsed,
      category: cat,
      notes: notes.trim() || undefined,
    };
    try {
      if (editing) {
        await api.put(`/expenses/${editing._id}`, payload);
      } else {
        await api.post("/expenses", payload);
      }
      setModalOpen(false);
      fetchExpenses();
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || err.response?.data?.error || "Unable to save expense."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = (item) => {
    Alert.alert(
      "Delete expense?",
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/expenses/${item._id}`);
              fetchExpenses();
            } catch (err) {
              Alert.alert("Error", "Unable to delete.");
            }
          },
        },
      ]
    );
  };

  const filtered = useMemo(() => {
    let arr = [...expenses];
    if (category !== "All") arr = arr.filter((e) => e.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      arr = arr.filter(
        (e) =>
          (e.title || "").toLowerCase().includes(q) ||
          (e.category || "").toLowerCase().includes(q) ||
          (e.notes || "").toLowerCase().includes(q)
      );
    }
    return arr;
  }, [expenses, category, query]);

  const totalAmount = useMemo(
    () => filtered.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filtered]
  );
  const thisMonth = useMemo(() => {
    const now = new Date();
    return filtered
      .filter((e) => {
        const d = new Date(e.date);
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      })
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [filtered]);

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loadingText}>Loading expenses...</Text>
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
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>{t("expensesEyebrow")}</Text>
            <Text style={styles.pageTitle}>{t("expensesTitle")}</Text>
            <Text style={styles.subtitle}>{t("expensesSubtitle")}</Text>
          </View>
          <TouchableOpacity style={styles.addPill} onPress={openAdd}>
            <Text style={styles.addPillText}>+ ADD</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statMini}>
            <Text style={styles.statMiniLabel}>TOTAL</Text>
            <Text style={styles.statMiniValue}>{formatMoney(totalAmount)}</Text>
          </View>
          <View style={styles.statMini}>
            <Text style={styles.statMiniLabel}>THIS MONTH</Text>
            <Text style={styles.statMiniValue}>{formatMoney(thisMonth)}</Text>
          </View>
          <View style={styles.statMini}>
            <Text style={styles.statMiniLabel}>TXNS</Text>
            <Text style={styles.statMiniValue}>{filtered.length}</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path d="M11 18a7 7 0 1 0 0-14M21 21l-4.3-4.3" stroke="#777" strokeWidth={2} strokeLinecap="round" />
          </Svg>
          <TextInput
            style={styles.searchInput}
            placeholder={t("expensesSearch")}
            placeholderTextColor="#666"
            value={query}
            onChangeText={setQuery}
          />
        </View>

        {/* Category chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {["All", ...CATEGORIES].map((c) => {
            const selected = category === c;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setCategory(c)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List */}
        {filtered.length === 0 ? (
          <EmptyState
            title={t("expensesNoExpenses")}
            hint={t("expensesEmptyHint")}
            actionLabel={t("expensesAddFirst")}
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
            <TouchableOpacity
              key={item._id || item.id}
              style={styles.expenseRow}
              onPress={() => openEdit(item)}
              activeOpacity={0.75}
            >
              <View style={[styles.expenseIcon, { backgroundColor: `${CATEGORY_COLORS[item.category] || "#9ca3af"}22` }]}>
                <View style={[styles.expenseDot, { backgroundColor: CATEGORY_COLORS[item.category] || "#9ca3af" }]} />
              </View>
              <View style={styles.expenseInfo}>
                <Text numberOfLines={1} style={styles.expenseTitle}>{item.title || "Expense"}</Text>
                <Text style={styles.expenseSub}>
                  {item.category} · {formatDate(item.date)}
                </Text>
              </View>
              <View style={styles.expenseRight}>
                <Text style={styles.expenseAmount}>-{formatMoney(item.amount)}</Text>
                <TouchableOpacity onPress={() => deleteExpense(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                    <Path d="M4 8h16M9 8V5h6v3M6 8l1.5 13a1 1 0 0 0 1 .9h7a1 1 0 0 0 1-.9L18 8" stroke="#f87171" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Add/Edit modal */}
      <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setModalOpen(false)}>
          <ScrollView style={styles.modalSheet} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editing ? t("expensesEditTitle") : t("expensesAddTitle")}</Text>

            <Text style={styles.inputLabel}>Title</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Dinner"
              placeholderTextColor="#666"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Amount</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 250"
              placeholderTextColor="#666"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.modalCats}>
              {CATEGORIES.map((c) => {
                const selected = cat === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.modalChip, selected && styles.modalChipSelected]}
                    onPress={() => setCat(c)}
                  >
                    <Text style={[styles.modalChipText, selected && styles.modalChipTextSelected]}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>Notes</Text>
            <TextInput
              style={[styles.modalInput, styles.modalNotes]}
              placeholder={t("expensesNotesPlaceholder")}
              placeholderTextColor="#666"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveExpense} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : editing ? t("expensesSaveChanges") : t("expensesAddButton")}</Text>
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
  eyebrow: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
  },
  pageTitle: {
    color: "#ffffff",
    fontSize: 28,
    fontFamily: "Sora_500Medium",
    letterSpacing: -0.8,
    marginTop: 4,
  },
  subtitle: { color: "#888", fontSize: 10, marginTop: 4 },
  addPill: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  addPillText: {
    color: "#050505",
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 11,
    letterSpacing: 1.5,
  },

  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statMini: {
    flex: 1,
    backgroundColor: "rgba(12,12,12,0.7)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  statMiniLabel: {
    color: "#777",
    fontSize: 7,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
  },
  statMiniValue: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Sora_600SemiBold",
    letterSpacing: -0.3,
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, color: "#fff", fontSize: 13, fontFamily: "Sora_400Regular" },

  chipsRow: { marginBottom: 14 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginRight: 8,
  },
  chipSelected: {
    backgroundColor: "rgba(125,92,255,0.2)",
    borderColor: "rgba(125,92,255,0.5)",
  },
  chipText: { color: "#aaaaaa", fontSize: 10, fontFamily: "Sora_400Regular" },
  chipTextSelected: { color: "#c4b5fd" },

  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  expenseIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  expenseDot: { width: 14, height: 14, borderRadius: 7 },
  expenseInfo: { flex: 1, minWidth: 0, gap: 4 },
  expenseTitle: { color: "#eeeeee", fontSize: 12, fontFamily: "Sora_500Medium" },
  expenseSub: { color: "#777", fontSize: 9, fontFamily: "Sora_400Regular" },
  expenseRight: { alignItems: "flex-end", gap: 6 },
  expenseAmount: {
    color: "#fb7185",
    fontSize: 12,
    fontFamily: "Sora_600SemiBold",
  },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    padding: 20,
    paddingBottom: 36,
    maxHeight: "82%",
  },
  modalHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitle: {
    color: "#ffffff",
    fontSize: 19,
    fontFamily: "Sora_500Medium",
    marginBottom: 16,
  },
  inputLabel: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginBottom: 6,
    marginTop: 12,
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
  modalNotes: { height: 70, textAlignVertical: "top" },
  modalCats: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  modalChip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  modalChipSelected: {
    backgroundColor: "rgba(125,92,255,0.22)",
    borderColor: "rgba(125,92,255,0.5)",
  },
  modalChipText: { color: "#aaaaaa", fontSize: 9, fontFamily: "Sora_400Regular" },
  modalChipTextSelected: { color: "#c4b5fd" },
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
