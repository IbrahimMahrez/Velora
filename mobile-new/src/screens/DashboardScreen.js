import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Image,
} from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop, Line, Text as SvgText } from "react-native-svg";
import api from "../api";
import { formatMoney } from "../utils/money";
import { t } from "../i18n/strings";
import { useAuth } from "../context/AuthContext";
import { colors, radii } from "../theme";
import {
  GlassCard,
  CardHeading,
  IconBox,
} from "../components/ui";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CHART_H = 140;

const formatDate = (date) => {
  if (!date) return "No date";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "No date";
  return parsedDate.toLocaleDateString("en-EG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function TrendChart({ data }) {
  const width = SCREEN_WIDTH - 76;
  const max = Math.max(...data.map((d) => d.total), 1);
  const stepX = width / (data.length - 1);
  const points = data.map((d, i) => {
    const x = i * stepX;
    const y = CHART_H - (d.total / max) * (CHART_H - 24) - 12;
    return { x, y, label: d.label, total: d.total };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
    .join(" ");
  const areaPath = `${linePath} L${width},${CHART_H} L0,${CHART_H} Z`;

  return (
    <View>
      <Svg width={width} height={CHART_H} style={{ overflow: "visible" }}>
        <Defs>
          <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#8b5cf6" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#8b5cf6" stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <Line
            key={f}
            x1="0"
            y1={CHART_H * f}
            x2={width}
            y2={CHART_H * f}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
          />
        ))}
        <Path d={areaPath} fill="url(#area)" />
        <Path d={linePath} stroke="#8b5cf6" strokeWidth={2.2} fill="none" />
      </Svg>
      <View style={styles.chartLabels}>
        {points.map((p, i) => (
          <Text key={i} style={styles.chartLabel}>
            {p.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function DashboardScreen({ onOpenAdmin }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [dashRes, trendRes] = await Promise.all([
        api.get("/dashboard", {
          headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
          params: { _t: Date.now() },
        }),
        api.get("/dashboard/monthly", { params: { months: 6 } }).catch(() => null),
      ]);

      setDashboard(dashRes.data);

      if (trendRes?.data?.data) {
        const rows = Array.isArray(trendRes.data.data) ? trendRes.data.data : [];
        setTrend(
          rows.map((row) => ({
            key: row.key,
            total: Number(row.total) || 0,
            label: String(row.key || "").slice(0, 7),
          }))
        );
      }
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error?.message ||
          err.message ||
          t("dashboardOverviewErr")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAll();
  };

  const stats = useMemo(() => {
    if (!dashboard) return [];
    return [
      {
        key: "expenses",
        title: t("dashboardTotalExpenses"),
        value: formatMoney(dashboard.expenses?.totalExpenses),
        icon: "wallet",
      },
      {
        key: "bills",
        title: t("dashboardBills"),
        value: formatMoney(dashboard.bills?.totalBillsAmount),
        icon: "receipt",
      },
      {
        key: "subs",
        title: t("dashboardSubscriptions"),
        value: formatMoney(dashboard.subscriptions?.monthlySubscriptionsCost),
        icon: "card",
      },
      {
        key: "goals",
        title: t("dashboardSavingsGoals"),
        value: `${dashboard.goals?.completedGoals || 0}/${dashboard.goals?.totalGoals || 0}`,
        icon: "target",
      },
    ];
  }, [dashboard]);

  const recentExpenses = useMemo(
    () => (Array.isArray(dashboard?.recentExpenses) ? dashboard.recentExpenses : []),
    [dashboard]
  );
  const upcomingBills = useMemo(
    () => (Array.isArray(dashboard?.upcomingBills) ? dashboard.upcomingBills : []),
    [dashboard]
  );
  const trendData = useMemo(
    () =>
      [...trend].reverse().map((row) => {
        let label = row.label;
        if (/^\d{4}-\d{2}$/.test(label)) {
          const d = new Date(`${label}-01T00:00:00`);
          if (!Number.isNaN(d.getTime())) {
            label = d.toLocaleDateString("en-EG", { month: "short" });
          }
        }
        return { ...row, label };
      }),
    [trend]
  );

  const userName = user?.name || user?.email?.split("@")[0] || "there";
  const planName =
    dashboard?.userPlan?.name || user?.plan?.name || user?.plan || "Free";

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>{t("dashboardLoading")}</Text>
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
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Topbar */}
        <View style={styles.topbar}>
          <View>
            <Text style={styles.eyebrow}>{t("dashboardWorkspace")}</Text>
            <Text style={styles.pageTitle}>{t("dashboardOverview")}</Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => {}}>
            <Text style={styles.avatarText}>
              {userName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Admin entry — only visible for admins */}
        {user?.isAdmin && onOpenAdmin ? (
          <TouchableOpacity style={styles.adminBanner} onPress={onOpenAdmin} activeOpacity={0.8}>
            <View style={styles.adminBannerIcon}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z" stroke="#c4b5fd" strokeWidth={1.6} strokeLinejoin="round" />
                <Path d="M12 10a2 2 0 1 0 0-4M12 10c.5 1.5 1.5 2 1.5 5" stroke="#c4b5fd" strokeWidth={1.6} strokeLinecap="round" />
              </Svg>
            </View>
            <View style={styles.adminBannerText}>
              <Text style={styles.adminBannerTitle}>ADMIN PANEL</Text>
              <Text style={styles.adminBannerHint}>{t("adminBannerHint")}</Text>
            </View>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M9 6l6 6-6 6" stroke="#a78bfa" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>
        ) : null}

        {/* Welcome */}
        <GlassCard style={styles.welcomeCard}>
          <View style={styles.welcomeInner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.welcomeEyebrow}>{t("dashboardGoodToSee")}</Text>
              <Text style={styles.welcomeTitle}>
                Welcome back <Text style={styles.welcomeStrong}>{userName}</Text>
              </Text>
              <Text style={styles.welcomeDesc}>
                {t("dashboardWelcomeDesc")} and stay ahead of your financial goals.
              </Text>
            </View>
            <View style={styles.planBadge}>
              <Text style={styles.planEyebrow}>{t("dashboardCurrentPlan")}</Text>
              <Text style={styles.planName}>{planName}</Text>
            </View>
          </View>
        </GlassCard>

        {/* Error */}
        {error ? (
          <GlassCard style={{ borderColor: "rgba(248,113,113,0.25)" }}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryPill} onPress={fetchAll}>
              <Text style={styles.retryPillText}>{t("dashboardRetry")}</Text>
            </TouchableOpacity>
          </GlassCard>
        ) : null}

        {/* Stats */}
        {dashboard ? (
          <View style={styles.statsGrid}>
            <View style={styles.statsRow}>
              {stats.slice(0, 2).map((s) => (
                <StatCardSmall
                  key={s.key}
                  index={stats.findIndex((x) => x.key === s.key)}
                  title={s.title}
                  value={s.value}
                />
              ))}
            </View>
            <View style={styles.statsRow}>
              {stats.slice(2).map((s) => (
                <StatCardSmall
                  key={s.key}
                  index={stats.findIndex((x) => x.key === s.key)}
                  title={s.title}
                  value={s.value}
                />
              ))}
            </View>
          </View>
        ) : null}

        {/* Financial overview */}
        {dashboard ? (
          <GlassCard style={{ marginBottom: 13 }}>
            <CardHeading
              eyebrow={t("dashboardFinancialOverview")}
              title={t("dashboardWhereMoney")}
              right={
                <IconBox bg="rgba(96,165,250,0.12)">
                  <WalletIcon color="#60a5fa" size={17} />
                </IconBox>
              }
            />
            <FinancialRow
              icon={<ArrowDown color="#fb7185" />}
              label={t("dashboardTotalExpensesRow")}
              value={formatMoney(dashboard.expenses?.totalExpenses)}
              color="#fb7185"
              bg="rgba(225,29,72,0.14)"
            />
            <FinancialRow
              icon={<ReceiptIcon color="#fb923c" />}
              label={t("dashboardPendingBills")}
              value={String(dashboard.bills?.pendingBills || 0)}
              color="#fb923c"
              bg="rgba(234,88,12,0.14)"
            />
            <FinancialRow
              icon={<CardIcon color="#60a5fa" />}
              label={t("dashboardMonthlySubs")}
              value={formatMoney(dashboard.subscriptions?.monthlySubscriptionsCost)}
              color="#60a5fa"
              bg="rgba(37,99,235,0.14)"
            />
            <FinancialRow
              icon={<CalendarIcon color="#a78bfa" />}
              label={t("dashboardInstallmentsRemaining")}
              value={formatMoney(dashboard.installments?.remainingAmount)}
              color="#a78bfa"
              bg="rgba(124,58,237,0.14)"
            />
          </GlassCard>
        ) : null}

        {/* Goals */}
        {dashboard ? (
          <GlassCard style={{ marginBottom: 13 }}>
            <CardHeading
              eyebrow={t("dashboardSavings")}
              title={t("dashboardYourGoals")}
              right={
                <IconBox bg="rgba(52,211,153,0.12)">
                  <TargetIcon color="#34d399" size={17} />
                </IconBox>
              }
            />
            <View style={styles.goalRow}>
              <GoalCircle
                percent={
                  dashboard.goals?.totalGoals
                    ? Math.round(
                        (dashboard.goals.completedGoals /
                          dashboard.goals.totalGoals) *
                          100
                      )
                    : 0
                }
              />
              <View style={styles.goalDetails}>
                <View>
                  <Text style={styles.goalNumber}>
                    {dashboard.goals?.completedGoals || 0}
                  </Text>
                  <Text style={styles.goalLabel}>{t("dashboardCompletedLabel")}</Text>
                </View>
                <View>
                  <Text style={styles.goalNumber}>
                    {dashboard.goals?.totalGoals || 0}
                  </Text>
                  <Text style={styles.goalLabel}>{t("dashboardTotalGoals")}</Text>
                </View>
              </View>
            </View>
          </GlassCard>
        ) : null}

        {/* Trend chart */}
        {trendData.length > 0 ? (
          <GlassCard style={{ marginBottom: 13 }}>
            <CardHeading
              eyebrow={t("dashboardSpendingTrend")}
              title={t("dashboardLast6Months")}
              right={
                <IconBox bg="rgba(139,92,246,0.14)">
                  <TrendIcon color="#a78bfa" size={17} />
                </IconBox>
              }
            />
            <TrendChart data={trendData} />
          </GlassCard>
        ) : null}

        {/* {t("dashboardRecentExpenses")} */}
        <GlassCard style={{ marginBottom: 13 }}>
          <CardHeading
            eyebrow={t("dashboardActivity")}
            title={t("dashboardRecentExpenses")}
            right={
              <IconBox bg="rgba(251,113,133,0.12)">
                <WalletIcon color="#fb7185" size={17} />
              </IconBox>
            }
          />
          {recentExpenses.length > 0 ? (
            recentExpenses.map((expense) => (
              <View style={styles.listItem} key={expense._id || expense.id}>
                <View style={styles.listLeft}>
                  <View style={[styles.listIcon, styles.expenseIcon]}>
                    <ArrowDown color="#fb7185" />
                  </View>
                  <View style={styles.listText}>
                    <Text numberOfLines={1} style={styles.listTitle}>
                      {expense.title || "Expense"}
                    </Text>
                    <Text style={styles.listSub}>
                      {formatDate(expense.date)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.listAmount, styles.negative]}>
                  -{formatMoney(expense.amount)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyNote}>{t("expensesNoExpenses")}.</Text>
          )}
        </GlassCard>

        {/* Upcoming bills */}
        <GlassCard>
          <CardHeading
            eyebrow={t("dashboardUpcoming")}
            title={t("dashboardNextBills")}
            right={
              <IconBox bg="rgba(251,146,60,0.12)">
                <ClockIcon color="#fb923c" size={17} />
              </IconBox>
            }
          />
          {upcomingBills.length > 0 ? (
            upcomingBills.map((bill) => (
              <View style={styles.listItem} key={bill._id || bill.id}>
                <View style={styles.listLeft}>
                  <View style={[styles.listIcon, styles.billIcon]}>
                    <ReceiptIcon color="#fb923c" />
                  </View>
                  <View style={styles.listText}>
                    <Text numberOfLines={1} style={styles.listTitle}>
                      {bill.title || bill.name || "Bill"}
                    </Text>
                    <Text style={styles.listSub}>
                      Due {formatDate(bill.dueDate)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.listAmount}>
                  {formatMoney(bill.amount)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyNote}>No upcoming bills.</Text>
          )}
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==================== subcomponents ====================

const STAT_PALETTES = [
  { accent: "linear-gradient", bg: "rgba(225,29,72,0.10)", iconBg: "rgba(225,29,72,0.16)", color: "#fb7185" },
  { accent: "linear-gradient", bg: "rgba(234,88,12,0.10)", iconBg: "rgba(234,88,12,0.16)", color: "#fb923c" },
  { accent: "linear-gradient", bg: "rgba(37,99,235,0.10)", iconBg: "rgba(37,99,235,0.16)", color: "#60a5fa" },
  { accent: "linear-gradient", bg: "rgba(5,150,105,0.10)", iconBg: "rgba(5,150,105,0.16)", color: "#34d399" },
];

function StatCardSmall({ title, value, index = 0 }) {
  const p = STAT_PALETTES[index % 4];
  return (
    <View style={[styles.statCard, { backgroundColor: p.bg }]}>
      <View style={[styles.statIconWrap, { backgroundColor: p.iconBg }]}>
        <View style={styles.statDot} />
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function FinancialRow({ icon, label, value, color, bg }) {
  return (
    <View style={styles.finRow}>
      <View style={styles.finLabel}>
        <View style={[styles.finIcon, { backgroundColor: bg }]}>{icon}</View>
        <Text style={styles.finLabelText}>{label}</Text>
      </View>
      <Text style={styles.finValue}>{value}</Text>
    </View>
  );
}

function GoalCircle({ percent }) {
  const clamped = Math.min(100, Math.max(0, percent));
  const angle = (clamped / 100) * 360;
  const circleRadius = 52;
  return (
    <View style={[styles.goalCircle, { borderColor: "#333333" }]}>
      <View>
        <Text style={styles.goalPercent}>{clamped}%</Text>
        <Text style={styles.goalCompleted}>{t("dashboardCompleted")}</Text>
      </View>
    </View>
  );
}

// SVG icon helpers (simple geometric paths)
function ArrowDown({ color }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M8 13l4 4 4-4" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
function WalletIcon({ color, size = 15 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7a2 2 0 0 1 2-2h12v3M4 7a2 2 0 0 0 2 2h13a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
function ReceiptIcon({ color }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M9 8h6M9 12h6" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
function CardIcon({ color }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M3 8h18M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M7 13h4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
function CalendarIcon({ color }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
      <Path d="M4 6h16v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6zM8 3v4M16 3v4M4 10h16" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
function TargetIcon({ color, size = 15 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 12m-0.5 0a0.5 0.5 0 1 0 1 0" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}
function TrendIcon({ color, size = 15 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 18l6-6 4 4 6-8" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
function ClockIcon({ color, size = 15 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 90 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888888", fontSize: 11, fontFamily: "Sora_400Regular" },

  topbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    marginTop: 4,
  },
  eyebrow: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    marginBottom: 4,
  },
  pageTitle: {
    color: "#ffffff",
    fontSize: 26,
    fontFamily: "Sora_500Medium",
    letterSpacing: -0.8,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#050505",
    fontSize: 15,
    fontFamily: "Sora_600SemiBold",
  },

  adminBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(124,58,237,0.16)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.4)",
    borderRadius: 18,
    padding: 13,
    marginBottom: 13,
  },
  adminBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "rgba(167,139,250,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  adminBannerText: { flex: 1, gap: 3 },
  adminBannerTitle: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: "JetBrainsMono_500Medium",
    letterSpacing: 1.6,
  },
  adminBannerHint: {
    color: "#a78bfa",
    fontSize: 9,
    fontFamily: "Sora_400Regular",
  },

  welcomeCard: { marginBottom: 14 },
  welcomeInner: { flexDirection: "row", alignItems: "center", gap: 16 },
  welcomeEyebrow: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
  },
  welcomeTitle: {
    color: "#ffffff",
    fontSize: 19,
    fontFamily: "Sora_400Regular",
    letterSpacing: -0.5,
    marginTop: 8,
    lineHeight: 26,
  },
  welcomeStrong: { fontFamily: "Sora_600SemiBold" },
  welcomeDesc: {
    color: "#888888",
    fontSize: 10,
    marginTop: 6,
    lineHeight: 16,
  },
  planBadge: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: "center",
    gap: 3,
  },
  planEyebrow: {
    color: "#777777",
    fontSize: 7,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.5,
  },
  planName: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: "Sora_600SemiBold",
  },

  errorText: { color: "#fca5a5", fontSize: 12, marginBottom: 10 },
  retryPill: {
    backgroundColor: "#ffffff",
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  retryPillText: { color: "#050505", fontFamily: "Sora_500Medium", fontSize: 11 },

  statsGrid: { gap: 10, marginBottom: 13 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    minHeight: 122,
    borderRadius: 18,
    padding: 14,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#ffffff", opacity: 0.85 },
  statTitle: {
    color: "#8f8f8f",
    fontSize: 9,
    fontFamily: "Sora_400Regular",
    marginTop: 10,
  },
  statValue: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Sora_600SemiBold",
    letterSpacing: -0.5,
    marginTop: 4,
  },

  finRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },
  finLabel: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  finIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  finLabelText: { color: "#999999", fontSize: 10, fontFamily: "Sora_400Regular" },
  finValue: { color: "#eeeeee", fontSize: 10, fontFamily: "Sora_600SemiBold" },

  goalRow: { flexDirection: "row", alignItems: "center", gap: 22 },
  goalCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111111",
  },
  goalPercent: {
    color: "#ffffff",
    fontSize: 20,
    fontFamily: "Sora_600SemiBold",
    textAlign: "center",
  },
  goalCompleted: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "Sora_400Regular",
    textAlign: "center",
  },
  goalDetails: { gap: 14 },
  goalNumber: {
    color: "#ffffff",
    fontSize: 19,
    fontFamily: "Sora_600SemiBold",
  },
  goalLabel: { color: "#777777", fontSize: 9, fontFamily: "Sora_400Regular" },

  chartLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  chartLabel: { color: "#777777", fontSize: 9, fontFamily: "Sora_400Regular" },

  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
    gap: 10,
  },
  listLeft: { flexDirection: "row", alignItems: "center", gap: 11, flex: 1, minWidth: 0 },
  listIcon: {
    width: 31,
    height: 31,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  expenseIcon: { backgroundColor: "rgba(225,29,72,0.14)" },
  billIcon: { backgroundColor: "rgba(234,88,12,0.14)" },
  listText: { flex: 1, minWidth: 0, gap: 3 },
  listTitle: { color: "#eeeeee", fontSize: 10, fontFamily: "Sora_500Medium" },
  listSub: { color: "#777777", fontSize: 8, fontFamily: "Sora_400Regular" },
  listAmount: {
    color: "#eeeeee",
    fontSize: 10,
    fontFamily: "Sora_600SemiBold",
    flexShrink: 0,
  },
  negative: { color: "#fb7185" },
  emptyNote: {
    color: "#777777",
    fontSize: 10,
    textAlign: "center",
    paddingVertical: 20,
    fontFamily: "Sora_400Regular",
  },
});
