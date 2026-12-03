import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import api from "../api";
import { t } from "../i18n/strings";
import { formatMoney } from "../utils/money";
import { colors, radii } from "../theme";

export default function AIScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  const [aiConsent, setAiConsent] = useState(null);
  const [consentSaving, setConsentSaving] = useState(false);
  const scrollRef = useRef(null);

  const fetchInsights = useCallback(async () => {
    try {
      const res = await api.get("/ai/insights");
      setInsights(res.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We could not analyze your data right now."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/ai/consent").then(({ data }) => {
      if (!active) return;
      const enabled = data?.aiDataConsent === true;
      setAiConsent(enabled);
      if (enabled) fetchInsights();
      else setLoading(false);
    }).catch(() => {
      if (active) {
        setAiConsent(false);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [fetchInsights]);

  const setConsent = async (enabled) => {
    setConsentSaving(true);
    try {
      await api.put("/ai/consent", { enabled });
      setAiConsent(enabled);
      if (enabled) fetchInsights();
      else {
        setInsights(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not update your AI data sharing choice.");
    } finally {
      setConsentSaving(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchInsights();
  };

  const ask = async () => {
    const q = query.trim();
    if (!q || asking) return;
    setQuery("");
    setMessages((m) => [...m, { type: "user", text: q }]);
    setAsking(true);
    try {
      const res = await api.post("/ai/chat", { message: q });
      const reply =
        res.data?.reply ||
        res.data?.message ||
        res.data?.response ||
        "I couldn't generate a response right now.";
      setMessages((m) => [...m, { type: "ai", text: reply }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { type: "ai", text: "Something went wrong. Please try again." },
      ]);
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color="#a78bfa" size="large" />
          <Text style={styles.loadingText}>Analyzing your finances...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (aiConsent !== true) {
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.loadingWrap}>
          <Text style={styles.pageTitle}>AI data sharing</Text>
          <Text style={styles.subtitle}>
            Velora sends your financial records, your questions, and receipt images you choose to scan to Google Gemini for AI features. These features stay off until you agree. You can turn sharing off at any time.
          </Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <TouchableOpacity disabled={consentSaving} style={styles.consentBtn} onPress={() => setConsent(true)}>
            <Text style={styles.consentBtnText}>{consentSaving ? "SAVING..." : "AGREE AND ENABLE AI"}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const spending = insights?.spending || null;
  const advice = insights?.advice || null;
  const subscriptions = insights?.subscriptions || null;
  const installments = insights?.installments || null;
  const goals = insights?.goals?.items || [];

  return (
    <SafeAreaView style={styles.page}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false} automaticallyAdjustKeyboardInsets={true}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#a78bfa" />}
        >
          <Text style={styles.eyebrow}>VELORA AI</Text>
          <TouchableOpacity disabled={consentSaving} onPress={() => setConsent(false)}>
            <Text style={styles.retryText}>TURN OFF AI DATA SHARING</Text>
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Your Financial{"\n"}Intelligence</Text>
          <Text style={styles.subtitle}>
            Ask anything about your money — powered by Gemini.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={fetchInsights}>
                <Text style={styles.retryText}>TRY AGAIN</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Overview stats */}
          {spending ? (
            <View style={styles.overviewCard}>
              <Text style={styles.cardLabel}>{t("aiOverview")}</Text>
              <Text style={styles.overviewValue}>{formatMoney(spending.total)}</Text>
              {Array.isArray(spending.categories) && spending.categories.length > 0 ? (
                <View style={styles.categoryList}>
                  {spending.categories.slice(0, 4).map((c, i) => (
                    <View key={i} style={styles.categoryRow}>
                      <Text style={styles.categoryName}>{c.category}</Text>
                      <Text style={styles.categoryAmount}>{formatMoney(c.amount)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.statRow}>
            <StatMini label="SUBSCRIPTIONS" value={subscriptions ? formatMoney(subscriptions.monthlyTotal) : "—"} />
            <StatMini label="INSTALLMENTS" value={installments ? formatMoney(installments.monthlyTotal) : "—"} />
            <StatMini label="GOALS" value={String(goals.length)} />
          </View>

          {/* AI advice */}
          {advice?.overallAdvice ? (
            <View style={styles.aiAdviceCard}>
              <View style={styles.aiHeader}>
                <View style={styles.aiIcon}>
                  <SparkIcon />
                </View>
                <Text style={styles.aiLabel}>{t("aiAdvice")}</Text>
              </View>
              <Text style={styles.aiAdvice}>{advice.overallAdvice}</Text>
            </View>
          ) : null}

          {/* Chat */}
          <View style={styles.chatSection}>
            <Text style={styles.chatLabel}>{t("aiAsk")}</Text>

            {messages.length === 0 ? (
              <View style={styles.chatEmpty}>
                <Text style={styles.chatEmptyText}>
                  Ask about your expenses, subscriptions, goals — anything about your money.
                </Text>
              </View>
            ) : (
              messages.map((msg, i) => (
                <View
                  key={i}
                  style={[styles.chatBubble, msg.type === "user" ? styles.chatUser : styles.chatAI]}
                >
                  <Text style={msg.type === "user" ? styles.chatUserText : styles.chatAIText}>
                    {msg.text}
                  </Text>
                </View>
              ))
            )}

            {asking && (
              <View style={[styles.chatBubble, styles.chatAI, { alignSelf: "flex-start" }]}>
                <ActivityIndicator size="small" color="#a78bfa" />
              </View>
            )}
          </View>
        </ScrollView>

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder={t("aiPlaceholder")}
            placeholderTextColor="#666"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={ask}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={ask}
            disabled={asking}
            activeOpacity={0.7}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M3 12l18-9-9 18-2-8-7-1z"
                stroke="#050505"
                strokeWidth={2}
                strokeLinejoin="round"
                fill="#050505"
              />
            </Svg>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function StatMini({ label, value }) {
  return (
    <View style={styles.statMini}>
      <Text style={styles.statMiniLabel}>{label}</Text>
      <Text style={styles.statMiniValue}>{value}</Text>
    </View>
  );
}

function SparkIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3zM19 13l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"
        stroke="#c4b5fd"
        strokeWidth={1.4}
        strokeLinejoin="round"
        fill="rgba(167,139,250,0.2)"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 20 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },

  eyebrow: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 27, fontFamily: "Sora_400Regular", letterSpacing: -0.8, marginTop: 6, lineHeight: 32 },
  subtitle: { color: "#999", fontSize: 11, marginTop: 8, marginBottom: 16 },

  errorBox: {
    backgroundColor: "rgba(248,113,113,0.1)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  errorText: { color: "#fca5a5", fontSize: 11, fontFamily: "Sora_400Regular" },
  retryBtn: { backgroundColor: "rgba(248,113,113,0.15)", borderRadius: 999, paddingVertical: 8, alignSelf: "flex-start", paddingHorizontal: 16 },
  retryText: { color: "#fca5a5", fontSize: 9, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  consentBtn: { backgroundColor: "#7d5cff", borderRadius: 999, paddingVertical: 12, alignSelf: "center", paddingHorizontal: 20, marginTop: 12 },
  consentBtnText: { color: "#fff", fontSize: 11, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 0.8 },

  overviewCard: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
  },
  cardLabel: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  overviewValue: { color: "#ffffff", fontSize: 26, fontFamily: "Sora_500Medium", letterSpacing: -0.8, marginTop: 8 },
  categoryList: { marginTop: 14, gap: 9 },
  categoryRow: { flexDirection: "row", justifyContent: "space-between" },
  categoryName: { color: "#aaa", fontSize: 10, fontFamily: "Sora_400Regular" },
  categoryAmount: { color: "#eeeeee", fontSize: 10, fontFamily: "Sora_600SemiBold" },

  statRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statMini: {
    flex: 1,
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  statMiniLabel: { color: "#777", fontSize: 6.5, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.2 },
  statMiniValue: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_600SemiBold" },

  aiAdviceCard: {
    backgroundColor: "rgba(124,58,237,0.14)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.3)",
    borderRadius: 16,
    padding: 15,
    marginBottom: 16,
    gap: 10,
  },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  aiIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: "rgba(167,139,250,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  aiLabel: { color: "#c4b5fd", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  aiAdvice: { color: "#e5e0ff", fontSize: 11, lineHeight: 19, fontFamily: "Sora_400Regular" },

  chatSection: { gap: 10 },
  chatLabel: { color: "#777", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8, marginBottom: 2 },
  chatEmpty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    padding: 22,
    alignItems: "center",
  },
  chatEmptyText: { color: "#666", fontSize: 10, textAlign: "center", lineHeight: 17, fontFamily: "Sora_400Regular" },
  chatBubble: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: "88%",
  },
  chatUser: { alignSelf: "flex-end", backgroundColor: "#7d5cff" },
  chatAI: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)" },
  chatUserText: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_400Regular", lineHeight: 18 },
  chatAIText: { color: "#dddddd", fontSize: 12, fontFamily: "Sora_400Regular", lineHeight: 18 },

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.09)",
    backgroundColor: "#0c0c0c",
  },
  input: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    color: "#ffffff",
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 13,
    fontFamily: "Sora_400Regular",
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#a78bfa",
    alignItems: "center", justifyContent: "center",
  },
});
