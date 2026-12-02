import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Modal,
  Pressable,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { t } from "../i18n/strings";
import DashboardScreen from "../screens/DashboardScreen";
import ExpensesScreen from "../screens/ExpensesScreen";
import SubscriptionsScreen from "../screens/SubscriptionsScreen";
import SavingGoalsScreen from "../screens/SavingGoalsScreen";
import BillsScreen from "../screens/BillsScreen";
import BudgetsScreen from "../screens/BudgetsScreen";
import FamilyScreen from "../screens/FamilyScreen";
import CalendarScreen from "../screens/CalendarScreen";
import InstallmentsScreen from "../screens/InstallmentsScreen";
import AIScreen from "../screens/AIScreen";
import SettingsScreen from "../screens/SettingsScreen";
import PlansScreen from "../screens/PlansScreen";
import ProfileScreen from "../screens/ProfileScreen";
import AdminScreen from "../screens/AdminScreen";
import { colors, radii } from "../theme";

const SCREENS = {
  dashboard: DashboardScreen,
  expenses: ExpensesScreen,
  bills: BillsScreen,
  savingGoals: SavingGoalsScreen,
  subscriptions: SubscriptionsScreen,
  installments: InstallmentsScreen,
  budgets: BudgetsScreen,
  family: FamilyScreen,
  calendar: CalendarScreen,
  ai: AIScreen,
  settings: SettingsScreen,
  plans: PlansScreen,
  profile: ProfileScreen,
  admin: AdminScreen,
};

const BOTTOM_TABS = [
  { key: "dashboard", labelKey: "navHome", icon: "home" },
  { key: "expenses", labelKey: "navExpenses", icon: "wallet" },
  { key: "bills", labelKey: "navBills", icon: "receipt" },
  { key: "savingGoals", labelKey: "navGoals", icon: "target" },
];

const MORE_ITEMS = [
  { key: "subscriptions", labelKey: "subscriptions", icon: "card" },
  { key: "installments", labelKey: "installments", icon: "calendar" },
  { key: "budgets", labelKey: "budgets", icon: "piggy" },
  { key: "family", labelKey: "family", icon: "users" },
  { key: "calendar", labelKey: "calendar", icon: "calendar" },
  { key: "ai", labelKey: "aiInsights", icon: "sparkles" },
  { key: "plans", labelKey: "plans", icon: "gem" },
  { key: "settings", labelKey: "settings", icon: "settings" },
  { key: "profile", labelKey: "profile", icon: "user" },
];

const ADMIN_ONLY_ITEM = { key: "admin", labelKey: "adminPanel", icon: "shield" };

function TabIcon({ name, active }) {
  const color = active ? "#7d5cff" : "#777777";
  const stroke = color;
  const common = { stroke, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };
  switch (name) {
    case "shield":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6l7-3z" {...common} />
          <Path d="M12 10a2 2 0 1 0 0-4M12 10c.5 1 1.5 1.5 1.5 4" {...common} />
        </Svg>
      );
    case "home":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4h-4v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9z" {...common} />
        </Svg>
      );
    case "wallet":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M4 8a2 2 0 0 1 2-2h12M4 8a2 2 0 0 0 2 2h13a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z" {...common} />
          <Path d="M16 14h4" {...common} />
        </Svg>
      );
    case "receipt":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" {...common} />
          <Path d="M9 8h6M9 12h6" {...common} />
        </Svg>
      );
    case "target":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" {...common} />
        </Svg>
      );
    case "card":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3 10h18" {...common} />
        </Svg>
      );
    case "calendar":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M5 5h14v15H5zM9 3v4M15 3v4M5 10h14" {...common} />
        </Svg>
      );
    case "piggy":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M14 5a7 7 0 0 1 7 7v3h2v3h-2a6 6 0 0 1-1.6 3H15a6 6 0 0 1-1-3h-3a6 6 0 0 1-1 3H6.6A6.5 6.5 0 0 1 5 18H3v-4h2v-2a7 7 0 0 1 9-7z" {...common} />
        </Svg>
      );
    case "users":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M9 11a3.5 3.5 0 1 0 0-7M2 21a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M18.5 14a7 7 0 0 1 3.5 7" {...common} />
        </Svg>
      );
    case "sparkles":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3zM19 13l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" {...common} />
        </Svg>
      );
    case "gem":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M7 4h10l4 6-9 10L3 10l4-6z" {...common} />
        </Svg>
      );
    case "settings":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 15a3 3 0 1 0 0-6M4 12l2-1M18 12l2-1M7.8 6.5l1 1.7M16.2 16.8l1 1.7M12 4v2M12 18v2M6.5 16.5l1.7-1M16 7.8l1.7-1" {...common} />
        </Svg>
      );
    case "user":
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 12a4 4 0 1 0 0-8M4 21a8 8 0 0 1 16 0" {...common} />
        </Svg>
      );
    default:
      return <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M4 12h16M4 6h16M4 18h16" {...common} /></Svg>;
  }
}

export default function MainTabs() {
  const { logout, user } = useAuth();
  const [active, setActive] = useState("dashboard");
  const [moreOpen, setMoreOpen] = useState(false);

  const ActiveComponent = SCREENS[active] || DashboardScreen;

  const visibleMoreItems = user?.isAdmin ? [...MORE_ITEMS, ADMIN_ONLY_ITEM] : MORE_ITEMS;

  const openScreen = (key) => {
    setActive(key);
    setMoreOpen(false);
  };

  const handleLogout = async () => {
    setMoreOpen(false);
    await logout();
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeTop} edges={["top"]}>
        <View style={{ flex: 1 }}>
          <ActiveComponent onOpenAdmin={() => openScreen("admin")} />
        </View>
      </SafeAreaView>

      {/* Bottom tab bar */}
      <View style={styles.tabBar}>
        {BOTTOM_TABS.map((tab) => {
          const isActive = active === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => openScreen(tab.key)}
              activeOpacity={0.7}
            >
              <TabIcon name={tab.icon} active={isActive} />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {t(tab.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          style={styles.tabItem}
          onPress={() => setMoreOpen(true)}
          activeOpacity={0.7}
        >
          <TabIcon name="more" active={moreOpen} />
          <Text style={[styles.tabLabel, moreOpen && styles.tabLabelActive]}>
            {t("navMore")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* More menu modal */}
      <Modal
        visible={moreOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setMoreOpen(false)}
      >
        <Pressable style={styles.moreBackdrop} onPress={() => setMoreOpen(false)}>
          <SafeAreaView style={styles.moreSheet} edges={["bottom"]}>
            <View style={styles.moreHandle} />
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.moreTitle}>VELORA</Text>
              <Text style={styles.moreSubtitle}>{t("moreAllSections")}</Text>
              <View style={styles.moreGrid}>
                {visibleMoreItems.map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={styles.moreCell}
                    onPress={() => openScreen(item.key)}
                  >
                    <View style={styles.moreIconWrap}>
                      <TabIcon name={item.icon} active={active === item.key} />
                    </View>
                    <Text style={styles.moreCellText}>{t(item.labelKey)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={styles.moreLogout} onPress={handleLogout}>
                <Text style={styles.moreLogoutText}>{t("moreLogout")}</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#050505" },
  safeTop: { flex: 1, backgroundColor: "#050505" },

  tabBar: {
    flexDirection: "row",
    backgroundColor: "#0c0c0c",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.09)",
    paddingTop: 8,
    paddingBottom: 18,
    paddingHorizontal: 8,
  },
  tabItem: { flex: 1, alignItems: "center", gap: 3 },
  tabLabel: {
    color: "#777777",
    fontSize: 9,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 0.6,
  },
  tabLabelActive: { color: "#a78bfa" },

  moreBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  moreSheet: {
    backgroundColor: "#121212",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "72%",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  moreHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 16,
  },
  moreTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontFamily: "Sora_200ExtraLight",
    letterSpacing: 3,
  },
  moreSubtitle: {
    color: "#777777",
    fontSize: 10,
    fontFamily: "JetBrainsMono_400Regular",
    letterSpacing: 1.5,
    marginBottom: 16,
    marginTop: 4,
  },
  moreGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  moreCell: {
    width: "31%",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 8,
  },
  moreIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(125,92,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  moreCellText: {
    color: "#dcdcdc",
    fontSize: 10,
    fontFamily: "Sora_400Regular",
    textAlign: "center",
  },
  moreLogout: {
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "rgba(248,113,113,0.08)",
  },
  moreLogoutText: {
    color: "#fb7185",
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 11,
    letterSpacing: 2,
  },
});
