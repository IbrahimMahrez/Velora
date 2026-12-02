import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { colors, radii } from "../theme";

const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const parseKey = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return toKey(d);
};

const EVENT_COLORS = {
  bill: "#fb923c",
  subscription: "#60a5fa",
  installment: "#a78bfa",
  goal: "#34d399",
};
const EVENT_LABELS = {
  bill: "Bill",
  installment: "Installment",
  subscription: "Subscription",
  goal: "Goal",
};

export default function CalendarScreen() {
  const today = new Date();
  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState(toKey(today));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAll = async () => {
    try {
      setError("");
      const [billsRes, instRes, subsRes, goalsRes] = await Promise.allSettled([
        api.get("/bills", { params: { limit: 200 } }),
        api.get("/installments"),
        api.get("/subscription"),
        api.get("/goal"),
      ]);

      const collected = [];

      if (billsRes.status === "fulfilled") {
        const bills = Array.isArray(billsRes.value.data?.bills) ? billsRes.value.data.bills : [];
        bills.forEach((b) => {
          const key = parseKey(b.dueDate);
          if (!key) return;
          collected.push({
            id: `bill-${b._id}`,
            dateKey: key,
            type: "bill",
            title: b.title || "Bill",
            amount: Number(b.amount) || 0,
          });
        });
      }

      if (instRes.status === "fulfilled") {
        const list = Array.isArray(instRes.value.data?.installments) ? instRes.value.data.installments : [];
        list.forEach((item) => {
          const key = parseKey(item.nextPaymentDate);
          if (!key) return;
          collected.push({
            id: `inst-${item._id}`,
            dateKey: key,
            type: "installment",
            title: item.productName || "Installment",
            amount: Number(item.monthlyPayment) || 0,
          });
        });
      }

      if (subsRes.status === "fulfilled") {
        const list = Array.isArray(subsRes.value.data?.subscriptions) ? subsRes.value.data.subscriptions : [];
        list.forEach((s) => {
          const key = parseKey(s.renewalDate);
          if (!key) return;
          collected.push({
            id: `sub-${s._id}`,
            dateKey: key,
            type: "subscription",
            title: s.name || "Subscription",
            amount: Number(s.price) || 0,
          });
        });
      }

      if (goalsRes.status === "fulfilled") {
        const list = Array.isArray(goalsRes.value.data?.savingGoals) ? goalsRes.value.data.savingGoals : [];
        list.forEach((g) => {
          const key = parseKey(g.deadline);
          if (!key) return;
          collected.push({
            id: `goal-${g._id}`,
            dateKey: key,
            type: "goal",
            title: g.title || "Goal",
            amount: Number(g.targetAmount) || 0,
          });
        });
      }

      setEvents(collected);
    } catch (err) {
      setError(err.message || "Unable to load schedule.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    setLoading(true);
    fetchAll();
  };

  const { weeks, weekdays, monthLabel, monthEvents } = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const start = new Date(cursor.y, cursor.m, 1 - lead);

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({
        key: toKey(d),
        day: d.getDate(),
        inMonth: d.getMonth() === cursor.m,
        isToday: toKey(d) === toKey(today),
      });
    }

    const weekRows = [];
    for (let w = 0; w < 6; w++) weekRows.push(cells.slice(w * 7, w * 7 + 7));

    const monday = new Date(2026, 8, 7);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      days.push(d.toLocaleDateString("en-EG", { weekday: "short" }));
    }

    const label = first.toLocaleDateString("en-EG", { month: "long", year: "numeric" });
    const prefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}`;
    const inMonth = events.filter((e) => e.dateKey.startsWith(prefix));

    return { weeks: weekRows, weekdays: days, monthLabel: label, monthEvents: inMonth };
  }, [cursor, events]);

  const byDay = useMemo(() => {
    const map = {};
    events.forEach((e) => {
      if (!map[e.dateKey]) map[e.dateKey] = [];
      map[e.dateKey].push(e);
    });
    return map;
  }, [events]);

  const selectedEvents = byDay[selected] || [];

  const monthTotals = useMemo(() => {
    const totals = { bill: 0, installment: 0, subscription: 0 };
    monthEvents.forEach((e) => {
      if (totals[e.type] !== undefined) totals[e.type] += Number(e.amount) || 0;
    });
    return totals;
  }, [monthEvents]);

  const moveMonth = (delta) => {
    setCursor((prev) => {
      const d = new Date(prev.y, prev.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };

  const goToday = () => {
    const now = new Date();
    setCursor({ y: now.getFullYear(), m: now.getMonth() });
    setSelected(toKey(now));
  };

  if (loading && events.length === 0) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#7d5cff" size="large" />
          <Text style={styles.loadingText}>Loading your schedule...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7d5cff" />}
      >
        <Text style={styles.eyebrow}>{t("calendarEyebrow")}</Text>
        <Text style={styles.pageTitle}>{t("calendarTitle")}</Text>
        <Text style={styles.subtitle}>{t("calendarSubtitle")}</Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchAll}>
              <Text style={styles.retryText}>TRY AGAIN</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Month navigation */}
        <View style={styles.navRow}>
          <TouchableOpacity style={styles.navBtn} onPress={() => moveMonth(-1)}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path d="M15 6l-6 6 6 6" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>
          <View style={styles.navLabelWrap}>
            <Text style={styles.navLabel}>{monthLabel}</Text>
          </View>
          <TouchableOpacity style={styles.navBtn} onPress={() => moveMonth(1)}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
              <Path d="M9 6l6 6-6 6" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>
          <TouchableOpacity style={styles.todayBtn} onPress={goToday}>
            <Text style={styles.todayBtnText}>TODAY</Text>
          </TouchableOpacity>
        </View>

        {/* Month totals */}
        <View style={styles.totalsRow}>
          <MonthTotal label={t("calendarBillsDue")} value={formatMoney(monthTotals.bill)} color="#fb923c" />
          <MonthTotal label="INSTALLMENTS" value={formatMoney(monthTotals.installment)} color="#a78bfa" />
          <MonthTotal label="RENEWALS" value={formatMoney(monthTotals.subscription)} color="#60a5fa" />
        </View>

        {/* Calendar grid */}
        <View style={styles.calendarCard}>
          <View style={styles.weekRow}>
            {weekdays.map((d, i) => (
              <Text key={i} style={styles.weekDay}>{d}</Text>
            ))}
          </View>
          {weeks.map((week, wIndex) => (
            <View key={wIndex} style={styles.weekRow}>
              {week.map((cell) => {
                const isSelected = selected === cell.key;
                const dayEvents = byDay[cell.key] || [];
                return (
                  <TouchableOpacity
                    key={cell.key}
                    style={[
                      styles.dayCell,
                      !cell.inMonth && styles.dayCellMuted,
                      cell.isToday && styles.dayCellToday,
                      isSelected && styles.dayCellSelected,
                    ]}
                    onPress={() => setSelected(cell.key)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        !cell.inMonth && styles.dayTextMuted,
                        isSelected && styles.dayTextSelected,
                      ]}
                    >
                      {cell.day}
                    </Text>
                    <View style={styles.dotsRow}>
                      {dayEvents.slice(0, 3).map((ev, i) => (
                        <View
                          key={i}
                          style={[styles.eventDot, { backgroundColor: EVENT_COLORS[ev.type] || "#888" }]}
                        />
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {/* Selected day details */}
        <Text style={styles.sectionLabel}>
          {selected === toKey(today) ? "TODAY" : "SELECTED DAY"}
        </Text>
        {selectedEvents.length === 0 ? (
          <View style={styles.emptyDay}>
            <Text style={styles.emptyDayText}>{t("calendarNoEvents")}</Text>
          </View>
        ) : (
          selectedEvents.map((event) => (
            <View key={event.id} style={styles.eventRow}>
              <View style={[styles.eventIcon, { backgroundColor: `${EVENT_COLORS[event.type]}22` }]}>
                <View style={[styles.eventDotBig, { backgroundColor: EVENT_COLORS[event.type] }]} />
              </View>
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle}>{event.title}</Text>
                <Text style={styles.eventType}>{EVENT_LABELS[event.type] || "Event"}</Text>
              </View>
              <Text style={styles.eventAmount}>{formatMoney(event.amount)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MonthTotal({ label, value, color }) {
  return (
    <View style={styles.totalCard}>
      <Text style={[styles.totalValue, { color }]}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },

  eyebrow: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 26, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 4 },
  subtitle: { color: "#888", fontSize: 10, marginTop: 4, marginBottom: 16 },

  errorBox: {
    backgroundColor: "rgba(248,113,113,0.1)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  errorText: { color: "#fca5a5", fontSize: 11 },
  retryBtn: { alignSelf: "flex-start" },
  retryText: { color: "#fca5a5", fontSize: 10, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },

  navRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  navBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    alignItems: "center", justifyContent: "center",
  },
  navLabelWrap: { flex: 1, alignItems: "center" },
  navLabel: { color: "#ffffff", fontSize: 15, fontFamily: "Sora_500Medium" },
  todayBtn: {
    borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14,
    backgroundColor: "rgba(125,92,255,0.2)",
    borderWidth: 1, borderColor: "rgba(125,92,255,0.4)",
  },
  todayBtnText: { color: "#c4b5fd", fontSize: 9, fontFamily: "JetBrainsMono_500Medium", letterSpacing: 1.2 },

  totalsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  totalCard: {
    flex: 1,
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 14, padding: 12, gap: 6,
  },
  totalValue: { fontSize: 13, fontFamily: "Sora_600SemiBold" },
  totalLabel: { color: "#777", fontSize: 6.5, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1 },

  calendarCard: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xl, padding: 12, marginBottom: 18,
  },
  weekRow: { flexDirection: "row" },
  weekDay: {
    flex: 1, textAlign: "center",
    color: "#666", fontSize: 9, fontFamily: "JetBrainsMono_400Regular",
    paddingVertical: 8, letterSpacing: 1,
  },
  dayCell: {
    flex: 1, aspectRatio: 1,
    alignItems: "center", justifyContent: "center",
    borderRadius: 10, gap: 2,
  },
  dayCellMuted: { opacity: 0.3 },
  dayCellToday: { borderWidth: 1, borderColor: "rgba(125,92,255,0.45)" },
  dayCellSelected: { backgroundColor: "#7d5cff" },
  dayText: { color: "#cccccc", fontSize: 12, fontFamily: "Sora_400Regular" },
  dayTextMuted: { color: "#555" },
  dayTextSelected: { color: "#ffffff", fontFamily: "Sora_600SemiBold" },
  dotsRow: { flexDirection: "row", gap: 2, height: 4 },
  eventDot: { width: 3.5, height: 3.5, borderRadius: 2 },

  sectionLabel: {
    color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8, marginBottom: 10,
  },
  emptyDay: { paddingVertical: 18, alignItems: "center" },
  emptyDayText: { color: "#555", fontSize: 11, fontFamily: "Sora_400Regular" },

  eventRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 12, borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  eventIcon: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  eventDotBig: { width: 12, height: 12, borderRadius: 6 },
  eventInfo: { flex: 1, gap: 2 },
  eventTitle: { color: "#eeeeee", fontSize: 11, fontFamily: "Sora_500Medium" },
  eventType: { color: "#888", fontSize: 8, fontFamily: "Sora_400Regular", textTransform: "uppercase", letterSpacing: 1 },
  eventAmount: { color: "#ffffff", fontSize: 11, fontFamily: "Sora_600SemiBold" },
});
