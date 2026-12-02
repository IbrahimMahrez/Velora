import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import api from "../api";
import { t } from "../i18n/strings";
import { colors, radii } from "../theme";
import Svg, { Path } from "react-native-svg";

const formatPrice = (v, cycle) => {
  const value = Number(v) || 0;
  if (value === 0) return "Free";
  return `${value}`;
};

export default function PlansScreen() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cycle, setCycle] = useState("monthly");
  const [purchasing, setPurchasing] = useState(null);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await api.get("/plans");
      const arr = Array.isArray(res.data?.plans)
        ? res.data.plans
        : Array.isArray(res.data)
        ? res.data
        : [];
      setPlans(arr);
    } catch (err) {
      console.error("Plans fetch error:", err.message);
      setPlans([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPlans();
  };

  const handleSubscribe = async (plan) => {
    if (plan.monthlyPrice === 0 && plan.yearlyPrice === 0) {
      Alert.alert("You're on Free", "You're already using the Free plan.");
      return;
    }
    Alert.alert(
      "Complete your subscription",
      `You will be redirected to Paymob's secure checkout for the ${plan.name} plan.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue payment",
          onPress: () => {
            Alert.alert(
              "Not available on mobile yet",
              "Payment integration with Paymob is available on the web version. Open the web app to complete payment."
            );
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
          <Text style={styles.loadingText}>Loading plans...</Text>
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
        <Text style={styles.eyebrow}>{t("plansEyebrow")}</Text>
        <Text style={styles.pageTitle}>{t("plansTitle")}</Text>
        <Text style={styles.subtitle}>
          {t("plansSubtitle")}
        </Text>

        {/* Billing toggle */}
        <View style={styles.toggleWrap}>
          <TouchableOpacity
            style={[styles.toggleBtn, cycle === "monthly" && styles.toggleBtnActive]}
            onPress={() => setCycle("monthly")}
          >
            <Text style={[styles.toggleText, cycle === "monthly" && styles.toggleTextActive]}>
              Monthly
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, cycle === "yearly" && styles.toggleBtnActive]}
            onPress={() => setCycle("yearly")}
          >
            <Text style={[styles.toggleText, cycle === "yearly" && styles.toggleTextActive]}>
              Yearly
            </Text>
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>SAVE 17%</Text>
            </View>
          </TouchableOpacity>
        </View>

        {plans.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No plans available</Text>
            <Text style={styles.emptyHint}>Please check back later.</Text>
          </View>
        ) : (
          plans.map((plan) => {
            const price = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
            const isFree = price === 0;
            return (
              <View
                key={plan._id || plan.id}
                style={[styles.planCard, plan.isPopular && styles.planCardPopular]}
              >
                {plan.isPopular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularBadgeText}>{t("plansPopular")}</Text>
                  </View>
                )}
                <Text style={styles.planName}>{(plan.name || "Free").toUpperCase()}</Text>
                <Text style={styles.planDesc}>{plan.description || ""}</Text>

                <View style={styles.priceRow}>
                  <Text style={styles.priceValue}>{formatPrice(price, cycle)}</Text>
                  {!isFree && (
                    <Text style={styles.priceCycle}>
                      {cycle === "monthly" ? " / month" : " / year"}
                    </Text>
                  )}
                </View>
                {cycle === "yearly" && !isFree && (
                  <Text style={styles.billedNote}>Billed annually</Text>
                )}

                <View style={styles.features}>
                  {(plan.features || []).map((feature, i) => (
                    <View key={i} style={styles.featureRow}>
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                        <Path
                          d="M5 13l4 4L19 7"
                          stroke="#10b981"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Svg>
                      <Text style={styles.featureText}>{feature}</Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.planBtn, plan.isPopular && styles.planBtnPopular]}
                  onPress={() => handleSubscribe(plan)}
                >
                  <Text
                    style={[styles.planBtnText, plan.isPopular && styles.planBtnTextPopular]}
                  >
                    {isFree ? t("plansFree") : t("plansSubscribe")}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}

        <Text style={styles.footer}>
          All payments are securely processed through Paymob. Upgrade or cancel anytime.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#050505" },
  content: { padding: 16, paddingBottom: 100 },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },
  eyebrow: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8 },
  pageTitle: { color: "#ffffff", fontSize: 29, fontFamily: "Sora_400Regular", letterSpacing: -1, marginTop: 6 },
  subtitle: { color: "#999", fontSize: 11, marginTop: 8, lineHeight: 18, marginBottom: 18 },

  toggleWrap: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999,
    padding: 4,
    alignSelf: "flex-start",
    marginBottom: 18,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  toggleBtnActive: { backgroundColor: "#ffffff" },
  toggleText: { color: "#aaa", fontSize: 11, fontFamily: "Sora_500Medium" },
  toggleTextActive: { color: "#050505" },
  saveBadge: { backgroundColor: "#10b981", borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  saveBadgeText: { color: "#050505", fontSize: 7, fontFamily: "Sora_700Bold", letterSpacing: 0.5 },

  planCard: {
    backgroundColor: "rgba(12,12,12,0.72)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: radii.xxl,
    padding: 22,
    marginBottom: 14,
  },
  planCardPopular: {
    borderColor: "rgba(125,92,255,0.5)",
    backgroundColor: "rgba(124,58,237,0.12)",
  },
  popularBadge: {
    backgroundColor: "#7d5cff",
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 12,
  },
  popularBadgeText: { color: "#ffffff", fontSize: 8, fontFamily: "Sora_700Bold", letterSpacing: 1.5 },
  planName: { color: "#a78bfa", fontSize: 12, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 2 },
  planDesc: { color: "#999", fontSize: 11, marginTop: 6, lineHeight: 17 },
  priceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 16 },
  priceValue: { color: "#ffffff", fontSize: 36, fontFamily: "Sora_300Light", letterSpacing: -1.5 },
  priceCycle: { color: "#888", fontSize: 11, fontFamily: "Sora_400Regular" },
  billedNote: { color: "#666", fontSize: 8, fontFamily: "Sora_400Regular", marginTop: 2 },

  features: { marginTop: 18, gap: 12 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { color: "#cccccc", fontSize: 11, fontFamily: "Sora_400Regular", flex: 1 },

  planBtn: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  planBtnPopular: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  planBtnText: { color: "#ffffff", fontSize: 10, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.6 },
  planBtnTextPopular: { color: "#050505" },

  emptyWrap: { alignItems: "center", paddingVertical: 50, gap: 8 },
  emptyTitle: { color: "#888", fontSize: 13, fontFamily: "Sora_400Regular" },
  emptyHint: { color: "#555", fontSize: 10 },
  footer: { color: "#555", fontSize: 9, textAlign: "center", marginTop: 8, lineHeight: 15 },
});
