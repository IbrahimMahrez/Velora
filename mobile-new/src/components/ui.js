import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { colors, radii } from "../theme";

// Liquid-glass card matching web dashboard-card / stat-card
export function GlassCard({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function CardHeading({ eyebrow, title, right }) {
  return (
    <View style={styles.cardHeading}>
      <View style={styles.cardHeadingText}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        {title ? <Text style={styles.title}>{title}</Text> : null}
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

export function IconBox({ children, bg }) {
  return (
    <View
      style={[
        styles.iconBox,
        { backgroundColor: bg || "rgba(255,255,255,0.06)" },
      ]}
    >
      {children}
    </View>
  );
}

export function StatCard({ icon, title, value, accent, glow, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.statCard, { backgroundColor: accent }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.statIcon, { backgroundColor: glow || "rgba(255,255,255,0.06)" }]}>
        {icon}
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </TouchableOpacity>
  );
}

export function EmptyState({ icon, title, hint, actionLabel, onAction }) {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIcon}>{icon}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
      {actionLabel ? (
        <TouchableOpacity style={styles.emptyBtn} onPress={onAction}>
          <Text style={styles.emptyBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function FormInput({ label, ...props }) {
  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        style={styles.inputText}
        placeholderTextColor="#777777"
        {...props}
      />
    </View>
  );
}

export function BtnPrimary({ title, onPress, disabled, style, textStyle }) {
  return (
    <TouchableOpacity
      style={[styles.btnPrimary, disabled && styles.btnDisabled, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
    >
      <Text style={[styles.btnPrimaryText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function BtnGhost({ title, onPress, disabled, style, textStyle }) {
  return (
    <TouchableOpacity
      style={[styles.btnGhost, disabled && styles.btnDisabled, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
    >
      <Text style={[styles.btnGhostText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function ScreenTitle({ eyebrow, title, subtitle, right }) {
  return (
    <View style={styles.screenTitleRow}>
      <View style={styles.screenTitleText}>
        {eyebrow ? <Text style={styles.screenEyebrow}>{eyebrow}</Text> : null}
        {title ? <Text style={styles.screenTitle}>{title}</Text> : null}
        {subtitle ? <Text style={styles.screenSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
    backgroundColor: "rgba(12, 12, 12, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.09)",
    padding: 18,
    marginBottom: 13,
  },
  cardHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  cardHeadingText: { flex: 1, gap: 5 },
  eyebrow: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
  },
  title: {
    color: "#ffffff",
    fontSize: 17,
    fontFamily: "Sora_500Medium",
    letterSpacing: -0.3,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statCard: {
    flex: 1,
    borderRadius: radii.lg,
    padding: 15,
    minHeight: 118,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    overflow: "hidden",
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  statTitle: {
    color: "#999999",
    fontSize: 9,
    fontFamily: "Sora_400Regular",
  },
  statValue: {
    color: "#ffffff",
    fontSize: 18,
    fontFamily: "Sora_600SemiBold",
    letterSpacing: -0.5,
    marginTop: 5,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    gap: 10,
  },
  emptyIcon: { opacity: 0.5 },
  emptyTitle: {
    color: "#888888",
    fontSize: 12,
    fontFamily: "Sora_400Regular",
  },
  emptyHint: {
    color: "#505050",
    fontSize: 10,
    textAlign: "center",
    lineHeight: 16,
    maxWidth: 260,
  },
  emptyBtn: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: "rgba(125, 92, 255, 0.35)",
    borderRadius: radii.pill,
    backgroundColor: "rgba(125, 92, 255, 0.12)",
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  emptyBtnText: {
    color: "#9b82ff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 0.8,
  },
  inputWrap: { gap: 6 },
  inputLabel: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
    textTransform: "uppercase",
  },
  inputText: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.14)",
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Sora_300Light",
    paddingVertical: 9,
  },
  btnPrimary: {
    backgroundColor: "#ffffff",
    borderRadius: radii.pill,
    paddingVertical: 15,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    color: "#050505",
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  btnGhost: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  btnGhostText: {
    color: "#ffffff",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  btnDisabled: { opacity: 0.45 },
  screenTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
    gap: 12,
  },
  screenTitleText: { flex: 1, gap: 3 },
  screenEyebrow: {
    color: "#777777",
    fontSize: 8,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.8,
  },
  screenTitle: {
    color: "#ffffff",
    fontSize: 26,
    fontFamily: "Sora_500Medium",
    letterSpacing: -0.8,
  },
  screenSubtitle: {
    color: "#888888",
    fontSize: 11,
    marginTop: 2,
  },
});
