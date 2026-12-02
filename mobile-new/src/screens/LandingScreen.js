import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import Svg, { Path } from "react-native-svg";
import { t } from "../i18n/strings";
import { colors, radii } from "../theme";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4";
const POSTER = require("../../assets/hero.png");

const FEATURES = [
  { title: "Track Expenses", desc: "Understand where your money goes with clear expense tracking.", icon: "ledger" },
  { title: "Subscriptions", desc: "Keep every recurring payment organized in one place.", icon: "repeat" },
  { title: "Bills & Installments", desc: "Stay ahead of upcoming bills and installments.", icon: "calendar" },
  { title: "Savings Goals", desc: "Create meaningful goals and watch your progress.", icon: "target" },
  { title: "Smart Reminders", desc: "Timely reminders so payments never catch you by surprise.", icon: "bell" },
  { title: "AI Insights", desc: "Discover smarter ways to spend, save and improve habits.", icon: "sparkles" },
];

const STEPS = [
  { title: "Track", desc: "Add your expenses, bills, subscriptions and goals." },
  { title: "Organize", desc: "Keep everything in one clear financial workspace." },
  { title: "Understand", desc: "Velora turns activity into meaningful insights." },
  { title: "Improve", desc: "Make better decisions and move closer to your goals." },
];

const STATS = [
  { value: "10K+", label: "Financial events tracked" },
  { value: "98%", label: "Reminders on time" },
  { value: "24/7", label: "Smart insights" },
  { value: "100%", label: "Your data control" },
];

export default function LandingScreen({ onGetStarted, onLogin }) {
  const player = useVideoPlayer(VIDEO_URL, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets={true}
      >
        {/* Hero (scrolls with the page — not fixed) */}
        <View style={styles.heroWrap}>
          <Image source={POSTER} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
          />
          <View style={styles.scrim} />

          <View style={styles.nav}>
            <Text style={styles.logo}>VELORA</Text>
            <TouchableOpacity style={styles.navBtn} onPress={onLogin}>
              <Text style={styles.navBtnText}>{t("login").toUpperCase()}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBody}>
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>{t("smartFinance")}</Text>
            </View>
            <Text style={styles.heroTitle}>
              {t("takeControl")}{"\n"}
              <Text style={styles.heroTitleItalic}>{t("yourFuture")}</Text>
            </Text>
            <Text style={styles.heroDesc}>{t("heroDesc")}</Text>
            <View style={styles.heroButtons}>
              <TouchableOpacity style={styles.primaryBtn} onPress={onGetStarted}>
                <Text style={styles.primaryBtnText}>{t("getStarted")}</Text>
                <ArrowIcon />
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn}>
                <Text style={styles.ghostBtnText}>{t("exploreVelora")}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.heroStats}>
              <Text style={styles.heroStat}>{t("navExpenses")}</Text>
              <Text style={styles.heroStat}>·</Text>
              <Text style={styles.heroStat}>{t("subscriptions")}</Text>
              <Text style={styles.heroStat}>·</Text>
              <Text style={styles.heroStat}>{t("savings")}</Text>
            </View>
          </View>
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>{t("everythingInPlace")}</Text>
          <Text style={styles.sectionTitle}>{t("financesOrganized")}</Text>
          <Text style={styles.sectionDesc}>{t("heroDesc")}</Text>

          <View style={styles.featuresGrid}>
            {FEATURES.map((f, i) => (
              <View key={i} style={styles.featureCard}>
                <FeatureIcon name={f.icon} />
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* How it works */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>{t("howItWorks")}</Text>
          <Text style={styles.sectionTitle}>{t("simpleSystem")}</Text>
          <View style={styles.stepsWrap}>
            {STEPS.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepIndex}>
                  <Text style={styles.stepIndexText}>{i + 1}</Text>
                </View>
                <View style={styles.stepText}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>{t("builtHabits")}</Text>
          <Text style={styles.sectionTitle}>{t("lessStress")}</Text>
          <View style={styles.statsGrid}>
            {STATS.map((s, i) => (
              <View key={i} style={styles.statCard}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Pricing CTA */}
        <View style={styles.ctaCard}>
          <Text style={styles.ctaEyebrow}>{t("startJourney")}</Text>
          <Text style={styles.ctaTitle}>{t("moneyClarity")}</Text>
          <Text style={styles.ctaDesc}>
            {t("heroDesc")}
          </Text>
          <TouchableOpacity style={styles.ctaBtn} onPress={onGetStarted}>
            <Text style={styles.ctaBtnText}>{t("getStartedFree")}</Text>
          </TouchableOpacity>
          <Text style={styles.ctaNote}>{t("startFreeNote")}</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerLogo}>VELORA</Text>
          <Text style={styles.footerText}>{t("footerNote")}</Text>
          <View style={styles.footerDivider} />
          <Text style={styles.footerCopyright}>{t("allRights")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ArrowIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="#050505"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FeatureIcon({ name }) {
  const color = "#a78bfa";
  const props = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none" };
  switch (name) {
    case "ledger":
      return (
        <Svg {...props}>
          <Path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
          <Path d="M9 8h6M9 12h6" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
        </Svg>
      );
    case "repeat":
      return (
        <Svg {...props}>
          <Path d="M4 7v6h6M20 17v-6h-6" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M20 11a8 8 0 0 0-14-4M4 13a8 8 0 0 0 14 4" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "calendar":
      return (
        <Svg {...props}>
          <Path d="M5 5h14v15H5zM9 3v4M15 3v4M5 10h14" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "target":
      return (
        <Svg {...props}>
          <Path d="M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" stroke={color} strokeWidth={1.7} />
        </Svg>
      );
    case "bell":
      return (
        <Svg {...props}>
          <Path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case "sparkles":
      return (
        <Svg {...props}>
          <Path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" stroke={color} strokeWidth={1.5} strokeLinejoin="round" fill="rgba(167,139,250,0.15)" />
        </Svg>
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#000000" },
  scroll: { flex: 1 },
  scrollContent: {},

  heroWrap: { height: 520, backgroundColor: "#000000", position: "relative", overflow: "hidden" },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  nav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 10,
    zIndex: 2,
  },
  logo: {
    color: "#ffffff",
    fontSize: 19,
    fontFamily: "Sora_200ExtraLight",
    letterSpacing: 3.2,
  },
  navBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  navBtnText: {
    color: "#ffffff",
    fontSize: 10,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.6,
  },

  heroBody: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 40,
    zIndex: 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 999,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 18,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#7d5cff" },
  badgeText: { color: "rgba(255,255,255,0.75)", fontSize: 10, fontFamily: "Sora_400Regular" },

  heroTitle: {
    color: "#ffffff",
    fontSize: 42,
    lineHeight: 48,
    fontFamily: "Sora_500Medium",
    letterSpacing: -1.2,
  },
  heroTitleItalic: {
    color: "#a78bfa",
    fontFamily: "Sora_400Regular",
    fontStyle: "italic",
  },
  heroDesc: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 16,
    maxWidth: 340,
    fontFamily: "Sora_400Regular",
  },
  heroButtons: { flexDirection: "row", gap: 10, marginTop: 24 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  primaryBtnText: { color: "#050505", fontSize: 12, fontFamily: "Sora_600SemiBold" },
  ghostBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 22,
  },
  ghostBtnText: { color: "#ffffff", fontSize: 12, fontFamily: "Sora_500Medium" },
  heroStats: { flexDirection: "row", gap: 14, marginTop: 26 },
  heroStat: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontFamily: "Sora_400Regular" },

  section: { paddingHorizontal: 20, paddingVertical: 22 },
  sectionEyebrow: {
    color: "#7d5cff",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 30,
    lineHeight: 38,
    fontFamily: "Sora_500Medium",
    letterSpacing: -1,
    marginBottom: 8,
  },
  sectionDesc: { color: "#999", fontSize: 12, lineHeight: 20, marginBottom: 20, fontFamily: "Sora_400Regular" },

  featuresGrid: { gap: 12 },
  featureCard: {
    backgroundColor: "rgba(18,18,18,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  featureTitle: { color: "#ffffff", fontSize: 14, fontFamily: "Sora_600SemiBold" },
  featureDesc: { color: "#999", fontSize: 11, lineHeight: 18, fontFamily: "Sora_400Regular" },

  stepsWrap: { gap: 4 },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.07)",
  },
  stepIndex: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: "rgba(125,92,255,0.18)",
    alignItems: "center", justifyContent: "center",
  },
  stepIndexText: { color: "#c4b5fd", fontSize: 16, fontFamily: "Sora_600SemiBold" },
  stepText: { flex: 1, gap: 2 },
  stepTitle: { color: "#ffffff", fontSize: 13, fontFamily: "Sora_500Medium" },
  stepDesc: { color: "#a0a0a0", fontSize: 10, lineHeight: 16, fontFamily: "Sora_400Regular" },

  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "47.5%",
    backgroundColor: "rgba(18,18,18,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 18,
    padding: 18,
    gap: 6,
  },
  statValue: { color: "#a78bfa", fontSize: 24, fontFamily: "Sora_600SemiBold", letterSpacing: -0.8 },
  statLabel: { color: "#999", fontSize: 9, lineHeight: 14, fontFamily: "Sora_400Regular" },

  ctaCard: {
    flexDirection: "column",
    marginHorizontal: 20,
    marginTop: 8,
    backgroundColor: "rgba(124,58,237,0.16)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.35)",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  ctaEyebrow: { color: "#a78bfa", fontSize: 8, fontFamily: "JetBrainsMono_400Regular", letterSpacing: 1.8, textTransform: "uppercase" },
  ctaTitle: { color: "#ffffff", fontSize: 22, fontFamily: "Sora_500Medium", letterSpacing: -0.6, textAlign: "center", lineHeight: 30 },
  ctaDesc: { color: "#c4b5fd", fontSize: 11, textAlign: "center", lineHeight: 18, fontFamily: "Sora_400Regular" },
  ctaBtn: { backgroundColor: "#ffffff", borderRadius: 999, paddingVertical: 12, paddingHorizontal: 24, marginTop: 2 },
  ctaBtnText: { color: "#050505", fontSize: 11, fontFamily: "Sora_600SemiBold" },
  ctaNote: { color: "#8b7fd4", fontSize: 8, fontFamily: "Sora_400Regular" },

  footer: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", padding: 24, alignItems: "center", gap: 10 },
  footerLogo: { color: "#ffffff", fontSize: 18, fontFamily: "Sora_200ExtraLight", letterSpacing: 3 },
  footerText: { color: "#888", fontSize: 9, textAlign: "center", lineHeight: 15, fontFamily: "Sora_400Regular", maxWidth: 300 },
  footerDivider: { width: 40, height: 1, backgroundColor: "rgba(255,255,255,0.14)", marginVertical: 2 },
  footerCopyright: { color: "#555", fontSize: 9, fontFamily: "Sora_400Regular" },
});
