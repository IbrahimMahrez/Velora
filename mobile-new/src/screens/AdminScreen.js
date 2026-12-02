import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Pressable,
  Switch,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { useAuth } from "../context/AuthContext";
import { colors, radii } from "../theme";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "users", label: "Users" },
  { key: "payments", label: "Payments" },
  { key: "plans", label: "Plans" },
  { key: "broadcast", label: "Broadcast" },
];

export default function AdminScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{t("adminEyebrow")}</Text>
        <Text style={styles.pageTitle}>{t("adminTitle")}</Text>
        <Text style={styles.subtitle}>Velora / Admin</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key)}
          >
            <Text
              style={[styles.tabText, tab === t.key && styles.tabTextActive]}
              numberOfLines={1}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "overview" && <OverviewTab />}
      {tab === "users" && <UsersTab />}
      {tab === "payments" && <PaymentsTab />}
      {tab === "plans" && <PlansTab />}
      {tab === "broadcast" && <BroadcastTab />}
    </SafeAreaView>
  );
}

// ======================================================
// OVERVIEW TAB
// ======================================================
function OverviewTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get("/admin/dashboard");
      setData(res.data?.data || res.data);
    } catch (err) {
      console.error("Admin dashboard error:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color="#7d5cff" size="large" />
        <Text style={styles.loadingText}>Loading admin dashboard...</Text>
      </View>
    );
  }

  const stats = data?.statistics || {};
  const recentPayments = Array.isArray(data?.recentPayments) ? data.recentPayments : [];
  const recentUsers = Array.isArray(data?.recentUsers) ? data.recentUsers : [];

  return (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7d5cff" />}
    >
      {/* Big revenue card */}
      <View style={styles.revenueCard}>
        <Text style={styles.revenueEyebrow}>TOTAL REVENUE</Text>
        <Text style={styles.revenueValue}>{formatMoney(stats.totalRevenue)}</Text>
        <Text style={styles.revenueMonth}>
          {formatMoney(stats.monthlyRevenue)} this month
        </Text>
      </View>

      {/* Stats grid */}
      <View style={styles.statGrid}>
        <StatCell label="TOTAL USERS" value={String(stats.totalUsers ?? 0)} />
        <StatCell label="VERIFIED" value={String(stats.verifiedUsers ?? 0)} />
        <StatCell label={t("instTotalPlans")} value={String(stats.totalPlans ?? 0)} />
        <StatCell label={t("instActivePlans")} value={String(stats.activePlans ?? 0)} />
        <StatCell label="TOTAL PAYMENTS" value={String(stats.totalPayments ?? 0)} />
        <StatCell label="PAID" value={String(stats.paidPayments ?? 0)} highlight />
        <StatCell label="PENDING" value={String(stats.pendingPayments ?? 0)} warn />
        <StatCell label="FAILED" value={String(stats.failedPayments ?? 0)} danger />
      </View>

      {/* Recent payments */}
      <Text style={styles.sectionLabel}>RECENT PAYMENTS</Text>
      {recentPayments.length === 0 ? (
        <Text style={styles.emptyText}>No payments yet.</Text>
      ) : (
        recentPayments.map((p, i) => (
          <View key={p._id || i} style={styles.miniRow}>
            <View style={styles.miniRowLeft}>
              <Text style={styles.miniTitle} numberOfLines={1}>
                {p.user?.name || "Unknown user"}
              </Text>
              <Text style={styles.miniSub}>
                {p.plan?.name || "Plan"} · {p.status || "pending"}
              </Text>
            </View>
            <Text style={styles.miniValue}>{formatMoney(p.amount)}</Text>
          </View>
        ))
      )}

      {/* Recent users */}
      <Text style={styles.sectionLabel}>RECENT USERS</Text>
      {recentUsers.length === 0 ? (
        <Text style={styles.emptyText}>No users yet.</Text>
      ) : (
        recentUsers.map((u, i) => (
          <View key={u._id || i} style={styles.miniRow}>
            <View style={styles.miniAvatar}>
              <Text style={styles.miniAvatarText}>
                {(u.name || "?").charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.miniRowLeft}>
              <Text style={styles.miniTitle} numberOfLines={1}>
                {u.name || "Unknown"}
              </Text>
              <Text style={styles.miniSub} numberOfLines={1}>
                {u.email}
              </Text>
            </View>
            <Text style={styles.miniPlan}>{String(u.plan || "free").toUpperCase()}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

// ======================================================
// USERS TAB
// ======================================================
function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchUsers = useCallback(async (q = "") => {
    try {
      const res = await api.get("/admin/users", {
        params: { search: q, limit: 50 },
      });
      const arr = Array.isArray(res.data?.data?.users)
        ? res.data.data.users
        : Array.isArray(res.data?.users)
        ? res.data.users
        : [];
      setUsers(arr);
    } catch (err) {
      console.error("Admin users error:", err.message);
      setUsers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers(search);
  }, [search]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUsers(search);
  };

  const openUser = async (user) => {
    setSelectedUser(user);
    setUserDetails(null);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/admin/users/${user._id}`);
      setUserDetails(res.data?.data || res.data);
    } catch (err) {
      Alert.alert("Error", "Unable to load user details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const deleteUser = (user) => {
    Alert.alert(
      "Delete user?",
      `Permanently delete "${user.name || user.email}" and all their data?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/admin/users/${user._id}`);
              setSelectedUser(null);
              setUserDetails(null);
              fetchUsers(search);
            } catch (err) {
              Alert.alert("Error", "Unable to delete user.");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.tabPage}>
      {/* Search */}
      <View style={styles.searchRow}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path d="M11 18a7 7 0 1 0 0-14M21 21l-4.3-4.3" stroke="#777" strokeWidth={2} strokeLinecap="round" />
        </Svg>
        <TextInput
          style={styles.searchInput}
          placeholder="Search users by name or email..."
          placeholderTextColor="#666"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.tabContent}
          showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7d5cff" />}
        >
          <Text style={styles.listCount}>{users.length} users found</Text>
          {users.map((u) => (
            <TouchableOpacity key={u._id} style={styles.userRow} onPress={() => openUser(u)}>
              <View style={styles.miniAvatar}>
                <Text style={styles.miniAvatarText}>
                  {(u.name || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.miniRowLeft}>
                <Text style={styles.miniTitle} numberOfLines={1}>{u.name || "Unknown"}</Text>
                <Text style={styles.miniSub} numberOfLines={1}>{u.email}</Text>
              </View>
              <View style={styles.userRight}>
                <Text style={styles.miniPlan}>{String(u.plan || "free").toUpperCase()}</Text>
                <Text style={styles.verifiedTag}>
                  {u.isVerified ? "VERIFIED" : "UNVERIFIED"}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
          {users.length === 0 && (
            <Text style={styles.emptyText}>No users found.</Text>
          )}
        </ScrollView>
      )}

      {/* User details modal */}
      <Modal visible={!!selectedUser} animationType="slide" transparent onRequestClose={() => setSelectedUser(null)}>
        <View style={styles.modalWrap}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedUser?.name || "User"}</Text>
              <TouchableOpacity onPress={() => setSelectedUser(null)}>
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                  <Path d="M6 6l12 12M18 6L6 18" stroke="#999" strokeWidth={2} strokeLinecap="round" />
                </Svg>
              </TouchableOpacity>
            </View>
            {detailsLoading ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color="#7d5cff" />
              </View>
            ) : userDetails ? (
              <ScrollView showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} contentContainerStyle={{ paddingBottom: 20 }}>
                <Text style={styles.sectionLabel}>{t("profileEyebrow")}</Text>
                <DetailRow label="Email" value={userDetails.user?.email} />
                <DetailRow label="Plan" value={String(userDetails.currentPlan?.plan?.name || "free").toUpperCase()} />
                <DetailRow label="Occupation" value={userDetails.user?.occupation || "—"} />
                <DetailRow
                  label="Verified"
                  value={userDetails.user?.isVerified ? "Yes" : "No"}
                />
                <DetailRow
                  label="Member since"
                  value={userDetails.user?.createdAt ? new Date(userDetails.user.createdAt).toLocaleDateString("en-EG", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                />

                <Text style={styles.sectionLabel}>STATISTICS</Text>
                <DetailRow label="Total payments" value={String(userDetails.statistics?.totalPayments ?? 0)} />
                <DetailRow label="Total paid" value={formatMoney(userDetails.statistics?.totalPaid)} />

                <TouchableOpacity style={styles.deleteUserBtn} onPress={() => deleteUser(selectedUser)}>
                  <Text style={styles.deleteUserBtnText}>DELETE THIS USER</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ======================================================
// PAYMENTS TAB
// ======================================================
function PaymentsTab() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const fetchPayments = useCallback(async (status) => {
    try {
      const params = { limit: 50 };
      if (status !== "all") params.status = status;
      const res = await api.get("/admin/payments", { params });
      const arr = Array.isArray(res.data?.data?.payments)
        ? res.data.data.payments
        : Array.isArray(res.data?.payments)
        ? res.data.payments
        : [];
      setPayments(arr);
    } catch (err) {
      console.error("Admin payments error:", err.message);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchPayments(filter);
  }, [filter, fetchPayments]);

  const totals = useMemo(
    () =>
      payments.reduce((acc, p) => {
        const amount = Number(p.amount) || 0;
        if (p.status === "paid") acc.paid += amount;
        else if (p.status === "pending") acc.pending += amount;
        else if (p.status === "failed") acc.failed += amount;
        return acc;
      }, { paid: 0, pending: 0, failed: 0 }),
    [payments]
  );

  return (
    <View style={styles.tabPage}>
      {/* Filters */}
      <View style={styles.chipsRow}>
        {["all", "paid", "pending", "failed"].map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, filter === f && styles.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
              {f.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Totals */}
      <View style={styles.totalsRow}>
        <MiniTotal label="PAID" value={formatMoney(totals.paid)} color="#34d399" />
        <MiniTotal label="PENDING" value={formatMoney(totals.pending)} color="#fbbf24" />
        <MiniTotal label="FAILED" value={formatMoney(totals.failed)} color="#f87171" />
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}>
          {payments.length === 0 ? (
            <Text style={styles.emptyText}>No payments found.</Text>
          ) : (
            payments.map((p, i) => (
              <View key={p._id || i} style={styles.paymentRow}>
                <View style={styles.miniAvatar}>
                  <Text style={styles.miniAvatarText}>
                    {(p.user?.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.miniRowLeft}>
                  <Text style={styles.miniTitle} numberOfLines={1}>
                    {p.user?.name || "Unknown"}
                  </Text>
                  <Text style={styles.miniSub} numberOfLines={1}>
                    {(p.plan?.name || "plan").toUpperCase()} · {p.billingCycle || "monthly"}
                  </Text>
                </View>
                <View style={styles.paymentRight}>
                  <Text style={styles.miniValue}>{formatMoney(p.amount)}</Text>
                  <StatusBadge status={p.status} />
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function MiniTotal({ label, value, color }) {
  return (
    <View style={styles.miniTotal}>
      <Text style={[styles.miniTotalValue, { color }]}>{value}</Text>
      <Text style={styles.miniTotalLabel}>{label}</Text>
    </View>
  );
}

function StatusBadge({ status }) {
  const stylesMap = {
    paid: { bg: "rgba(16,185,129,0.18)", text: "#34d399" },
    pending: { bg: "rgba(251,191,36,0.18)", text: "#fbbf24" },
    failed: { bg: "rgba(225,29,72,0.18)", text: "#fb7185" },
  };
  const c = stylesMap[status] || stylesMap.pending;
  return (
    <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
      <Text style={[styles.statusBadgeText, { color: c.text }]}>
        {(status || "PENDING").toUpperCase()}
      </Text>
    </View>
  );
}

// ======================================================
// PLANS TAB
// ======================================================
function PlansTab() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editPlan, setEditPlan] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await api.get("/admin/plans");
      const arr = Array.isArray(res.data?.data?.plans)
        ? res.data.data.plans
        : Array.isArray(res.data?.plans)
        ? res.data.plans
        : [];
      setPlans(arr);
    } catch (err) {
      console.error("Admin plans error:", err.message);
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const deletePlan = (plan) => {
    Alert.alert(
      "Delete plan?",
      "Cannot delete a plan that is currently assigned to users.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/admin/plans/${plan._id}`);
              fetchPlans();
            } catch (err) {
              Alert.alert("Error", err.response?.data?.message || "Unable to delete.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color="#7d5cff" size="large" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}>
      {plans.map((plan) => (
        <View
          key={plan._id}
          style={[styles.planCard, plan.isPopular && styles.planCardPopular]}
        >
          {plan.isPopular && (
            <View style={styles.popularChip}>
              <Text style={styles.popularChipText}>POPULAR</Text>
            </View>
          )}
          <View style={styles.planTop}>
            <Text style={styles.planName}>{(plan.name || "").toUpperCase()}</Text>
            <View style={plan.isActive ? styles.activeDotWrap : styles.inactiveDotWrap}>
              <View style={plan.isActive ? styles.activeDot : styles.inactiveDot} />
              <Text style={styles.activeDotText}>{plan.isActive ? "ACTIVE" : "INACTIVE"}</Text>
            </View>
          </View>
          <Text style={styles.planDesc} numberOfLines={2}>{plan.description}</Text>
          <View style={styles.planPriceRow}>
            <Text style={styles.planPrice}>{plan.monthlyPrice}</Text>
            <Text style={styles.planPriceLabel}>/ month</Text>
            <Text style={styles.planPriceSep}>·</Text>
            <Text style={styles.planPrice}>{plan.yearlyPrice}</Text>
            <Text style={styles.planPriceLabel}>/ year</Text>
          </View>
          <Text style={styles.planFeaturesCount}>
            {(plan.features || []).length} features · {plan.duration || 30} days
          </Text>
          <View style={styles.planActions}>
            <TouchableOpacity style={styles.planEditBtn} onPress={() => { setEditPlan(plan); setFormOpen(true); }}>
              <Text style={styles.planEditBtnText}>EDIT</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.planDeleteBtn} onPress={() => deletePlan(plan)}>
              <Text style={styles.planDeleteBtnText}>DELETE</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <PlanForm
        visible={formOpen}
        plan={editPlan}
        onClose={() => { setFormOpen(false); setEditPlan(null); }}
        onSaved={() => { setFormOpen(false); setEditPlan(null); fetchPlans(); }}
      />
    </ScrollView>
  );
}

function PlanForm({ visible, plan, onClose, onSaved }) {
  const [description, setDescription] = useState("");
  const [monthlyPrice, setMonthlyPrice] = useState("");
  const [yearlyPrice, setYearlyPrice] = useState("");
  const [duration, setDuration] = useState("30");
  const [features, setFeatures] = useState("");
  const [isPopular, setIsPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (plan) {
      setDescription(plan.description || "");
      setMonthlyPrice(String(plan.monthlyPrice ?? 0));
      setYearlyPrice(String(plan.yearlyPrice ?? 0));
      setDuration(String(plan.duration ?? 30));
      setFeatures((plan.features || []).join("\n"));
      setIsPopular(!!plan.isPopular);
      setIsActive(plan.isActive !== false);
    }
  }, [plan]);

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        description,
        monthlyPrice: Number(monthlyPrice) || 0,
        yearlyPrice: Number(yearlyPrice) || 0,
        duration: Number(duration) || 30,
        features: features.split("\n").map((f) => f.trim()).filter(Boolean),
        isPopular,
        isActive,
      };
      await api.patch(`/admin/plans/${plan._id}`, body);
      onSaved();
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Unable to update plan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalWrap}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit {plan?.name} plan</Text>
            <TouchableOpacity onPress={onClose}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                <Path d="M6 6l12 12M18 6L6 18" stroke="#999" strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 20 }}>
            <Text style={styles.formLabel}>DESCRIPTION</Text>
            <TextInput
              style={styles.formInput}
              value={description}
              onChangeText={setDescription}
              placeholder="What does this plan include?"
              placeholderTextColor="#666"
              multiline
            />

            <Text style={styles.formLabel}>MONTHLY PRICE</Text>
            <TextInput
              style={styles.formInput}
              value={monthlyPrice}
              onChangeText={setMonthlyPrice}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#666"
            />

            <Text style={styles.formLabel}>YEARLY PRICE</Text>
            <TextInput
              style={styles.formInput}
              value={yearlyPrice}
              onChangeText={setYearlyPrice}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#666"
            />

            <Text style={styles.formLabel}>DURATION (days)</Text>
            <TextInput
              style={styles.formInput}
              value={duration}
              onChangeText={setDuration}
              keyboardType="number-pad"
              placeholder="30"
              placeholderTextColor="#666"
            />

            <Text style={styles.formLabel}>FEATURES (one per line)</Text>
            <TextInput
              style={[styles.formInput, styles.featuresInput]}
              value={features}
              onChangeText={setFeatures}
              placeholder={"Expense tracking\nAI insights"}
              placeholderTextColor="#666"
              multiline
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Popular plan</Text>
              <Switch value={isPopular} onValueChange={setIsPopular} trackColor={{ false: "#333", true: "#7d5cff" }} thumbColor="#fff" />
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Active (visible to users)</Text>
              <Switch value={isActive} onValueChange={setIsActive} trackColor={{ false: "#333", true: "#7d5cff" }} thumbColor="#fff" />
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={save} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? "SAVING..." : t("expensesSaveChanges")}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ======================================================
// BROADCAST TAB
// ======================================================
function BroadcastTab() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const send = async () => {
    const t = title.trim();
    const m = message.trim();
    if (t.length < 3 || m.length < 5) {
      Alert.alert("Validation", "Title must be at least 3 characters and message at least 5 characters.");
      return;
    }
    Alert.alert("Send broadcast?", "This sends a notification to ALL users.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Send to all users",
        onPress: async () => {
          setSending(true);
          try {
            const res = await api.post("/admin/broadcast", { title: t, message: m });
            const count = res.data?.notifiedUsers ?? 0;
            const push = res.data?.pushSent ?? 0;
            Alert.alert("Sent", `Notification sent to ${count} users (${push} push delivered).`);
            setTitle("");
            setMessage("");
          } catch (err) {
            Alert.alert("Error", err.response?.data?.message || "Unable to send broadcast.");
          } finally {
            setSending(false);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true} keyboardShouldPersistTaps="handled">
      <View style={styles.broadcastIntro}>
        <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
          <Path d="M4 11l16-6-6 16-2-8-8-2z" stroke="#a78bfa" strokeWidth={1.5} strokeLinejoin="round" fill="rgba(167,139,250,0.15)" />
        </Svg>
        <Text style={styles.broadcastTitle}>Message all users</Text>
        <Text style={styles.broadcastHint}>
          Sends an in-app notification to every user (plus browser push for opted-in devices). No emails are sent.
        </Text>
      </View>

      <Text style={styles.formLabel}>NOTIFICATION TITLE</Text>
      <TextInput
        style={styles.formInput}
        placeholder="e.g. New feature is live"
        placeholderTextColor="#666"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.formLabel}>MESSAGE</Text>
      <TextInput
        style={[styles.formInput, styles.featuresInput]}
        placeholder="Write your announcement..."
        placeholderTextColor="#666"
        value={message}
        onChangeText={setMessage}
        multiline
      />

      <TouchableOpacity style={styles.broadcastSendBtn} onPress={send} disabled={sending}>
        <Text style={styles.broadcastSendBtnText}>
          {sending ? "SENDING..." : "SEND TO ALL USERS"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ======================================================
// Shared bits
// ======================================================
function StatCell({ label, value, highlight, warn, danger }) {
  return (
    <View style={styles.statCell}>
      <Text
        style={[
          styles.statCellValue,
          highlight && { color: "#34d399" },
          warn && { color: "#fbbf24" },
          danger && { color: "#fb7185" },
        ]}
      >
        {value}
      </Text>
      <Text style={styles.statCellLabel}>{label}</Text>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value ?? "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  header: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 },
  eyebrow: {
    color: "#a78bfa",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
  },
  pageTitle: {
    color: "#ffffff",
    fontSize: 27,
    fontFamily: "Sora_500Medium",
    letterSpacing: -0.8,
    marginTop: 5,
  },
  subtitle: { color: "#777777", fontSize: 10, marginTop: 4, fontFamily: "Sora_400Regular" },

  tabs: {
    flexDirection: "row",
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: "rgba(125,92,255,0.22)",
    borderColor: "rgba(125,92,255,0.5)",
  },
  tabText: { color: "#888", fontSize: 10, fontFamily: "Sora_400Regular" },
  tabTextActive: { color: "#c4b5fd", fontFamily: "Sora_500Medium" },

  tabPage: { flex: 1 },
  tabContent: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 60, gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },

  revenueCard: {
    backgroundColor: "rgba(124,58,237,0.14)",
    borderWidth: 1,
    borderColor: "rgba(125,92,255,0.35)",
    borderRadius: 20,
    padding: 20,
    marginBottom: 13,
  },
  revenueEyebrow: {
    color: "#a78bfa",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
  },
  revenueValue: {
    color: "#ffffff",
    fontSize: 32,
    fontFamily: "Sora_500Medium",
    letterSpacing: -1.2,
    marginTop: 10,
  },
  revenueMonth: { color: "#c4b5fd", fontSize: 11, fontFamily: "Sora_400Regular", marginTop: 6 },

  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 16 },
  statCell: {
    width: "48%",
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  statCellValue: { color: "#ffffff", fontSize: 20, fontFamily: "Sora_600SemiBold", letterSpacing: -0.6 },
  statCellLabel: { color: "#666", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },

  sectionLabel: {
    color: "#777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginTop: 14,
    marginBottom: 10,
  },
  emptyText: { color: "#555", fontSize: 11, paddingVertical: 12, fontFamily: "Sora_400Regular" },
  listCount: { color: "#777", fontSize: 9, fontFamily: "JetBrainsMono_400Regular", marginBottom: 10 },

  miniRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  miniRowLeft: { flex: 1, minWidth: 0, gap: 2 },
  miniTitle: { color: "#eee", fontSize: 11, fontFamily: "Sora_500Medium" },
  miniSub: { color: "#777", fontSize: 9, fontFamily: "Sora_400Regular" },
  miniValue: { color: "#ffffff", fontSize: 11, fontFamily: "Sora_600SemiBold" },
  miniAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center", justifyContent: "center",
  },
  miniAvatarText: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_500Medium" },
  miniPlan: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1 },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  searchInput: { flex: 1, color: "#fff", fontSize: 13, fontFamily: "Sora_400Regular" },

  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  userRight: { alignItems: "flex-end", gap: 3 },
  verifiedTag: { color: "#777", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 0.8 },

  chipsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
  },
  chipActive: { backgroundColor: "rgba(125,92,255,0.22)", borderColor: "rgba(125,92,255,0.5)" },
  chipText: { color: "#aaa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  chipTextActive: { color: "#c4b5fd" },

  totalsRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginTop: 12, marginBottom: 4 },
  miniTotal: {
    flex: 1, backgroundColor: "rgba(12,12,12,0.72)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)", borderRadius: 14, padding: 12, gap: 5,
  },
  miniTotalValue: { fontSize: 13, fontFamily: "Sora_600SemiBold" },
  miniTotalLabel: { color: "#666", fontSize: 7, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },

  paymentRow: {
    flexDirection: "row", alignItems: "center", gap: 11,
    paddingVertical: 11, borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  paymentRight: { alignItems: "flex-end", gap: 5 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusBadgeText: { fontSize: 7, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 0.8 },

  planCard: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
  },
  planCardPopular: { borderColor: "rgba(125,92,255,0.45)" },
  popularChip: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(125,92,255,0.2)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  popularChipText: { color: "#c4b5fd", fontSize: 8, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1 },
  planTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 10 },
  planName: { color: "#ffffff", fontSize: 15, fontFamily: "Sora_600SemiBold", letterSpacing: 1.5 },
  planDesc: { color: "#999", fontSize: 10, lineHeight: 16 },
  planPriceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 10 },
  planPrice: { color: "#ffffff", fontSize: 18, fontFamily: "Sora_600SemiBold" },
  planPriceLabel: { color: "#777", fontSize: 10, fontFamily: "Sora_400Regular" },
  planPriceSep: { color: "#444" },
  planFeaturesCount: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", marginTop: 8 },
  planActions: { flexDirection: "row", gap: 8, marginTop: 14 },
  planEditBtn: { flex: 1, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingVertical: 10, alignItems: "center" },
  planEditBtnText: { color: "#ffffff", fontSize: 9, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  planDeleteBtn: { flex: 1, borderWidth: 1, borderColor: "rgba(248,113,113,0.35)", borderRadius: 999, paddingVertical: 10, alignItems: "center", backgroundColor: "rgba(248,113,113,0.08)" },
  planDeleteBtnText: { color: "#fb7185", fontSize: 9, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },

  activeDotWrap: { flexDirection: "row", alignItems: "center", gap: 5 },
  inactiveDotWrap: { flexDirection: "row", alignItems: "center", gap: 5 },
  activeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#34d399" },
  inactiveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#888" },
  activeDotText: { color: "#34d399", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1 },

  modalWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#141414",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    padding: 20,
    paddingBottom: 30,
    maxHeight: "88%",
  },
  modalHandle: {
    width: 44, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center", marginBottom: 16,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  modalTitle: { color: "#ffffff", fontSize: 18, fontFamily: "Sora_500Medium" },

  detailRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  detailLabel: { color: "#777", fontSize: 10, fontFamily: "Sora_400Regular" },
  detailValue: { color: "#ffffff", fontSize: 11, fontFamily: "Sora_500Medium", maxWidth: "60%", textAlign: "right" },

  deleteUserBtn: {
    borderWidth: 1, borderColor: "rgba(248,113,113,0.35)",
    borderRadius: 12, paddingVertical: 14, alignItems: "center",
    backgroundColor: "rgba(248,113,113,0.1)", marginTop: 18,
  },
  deleteUserBtnText: { color: "#fb7185", fontSize: 10, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.5 },

  formLabel: {
    color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6, marginTop: 12, marginBottom: 6,
  },
  formInput: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 12, color: "#ffffff", fontSize: 13,
    fontFamily: "Sora_400Regular",
    paddingHorizontal: 14, paddingVertical: 11,
  },
  featuresInput: { minHeight: 80, textAlignVertical: "top" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  switchLabel: { color: "#dddddd", fontSize: 11, fontFamily: "Sora_400Regular" },
  saveBtn: { backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 16, alignItems: "center", marginTop: 16 },
  saveBtnText: { color: "#050505", fontFamily: "JetBrainsMono_500Medium", fontSize: 11, letterSpacing: 1.6 },

  broadcastIntro: { alignItems: "center", gap: 10, paddingVertical: 18 },
  broadcastTitle: { color: "#ffffff", fontSize: 17, fontFamily: "Sora_500Medium" },
  broadcastHint: { color: "#999", fontSize: 10, textAlign: "center", lineHeight: 17, maxWidth: 300 },
  broadcastSendBtn: { backgroundColor: "#7d5cff", borderRadius: 999, paddingVertical: 16, alignItems: "center", marginTop: 16 },
  broadcastSendBtnText: { color: "#ffffff", fontSize: 11, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1.6 },
});
