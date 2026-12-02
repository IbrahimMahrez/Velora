import { useEffect, useState } from "react";
import {
  StatusBar,
  ActivityIndicator,
  Text,
  View,
  StyleSheet,
} from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider } from "./src/context/ThemeContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { SettingsProvider } from "./src/context/SettingsContext";
import { FONT_MAP } from "./src/fonts";
import LandingScreen from "./src/screens/LandingScreen";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import ForgotPasswordScreen from "./src/screens/ForgotPasswordScreen";
import ResetPasswordScreen from "./src/screens/ResetPasswordScreen";
import VerifyEmailScreen from "./src/screens/VerifyEmailScreen";
import MainTabs from "./src/navigation/MainTabs";

SplashScreen.preventAutoHideAsync().catch(() => {});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  text: {
    marginTop: 12,
    color: "rgba(255, 255, 255, 0.62)",
    fontSize: 13,
    letterSpacing: 0.14,
  },
});

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONT_MAP);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#7d5cff" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <SettingsProvider>
            <StatusBar barStyle="light-content" backgroundColor="#000000" />
            <AppRouter />
          </SettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppRouter() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#7d5cff" />
        <Text style={styles.text}>جاري التحميل...</Text>
      </View>
    );
  }

  return user ? <MainTabs /> : <AuthStack />;
}

function AuthStack() {
  const [screen, setScreen] = useState("landing");

  if (screen === "landing") {
    return (
      <LandingScreen
        onGetStarted={() => setScreen("register")}
        onLogin={() => setScreen("login")}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      {screen === "login" ? (
        <LoginScreen
          onGoToRegister={() => setScreen("register")}
          onGoToForgot={() => setScreen("forgot")}
          onGoToLanding={() => setScreen("landing")}
        />
      ) : screen === "register" ? (
        <RegisterScreen onGoToLogin={() => setScreen("login")} />
      ) : screen === "forgot" ? (
        <ForgotPasswordScreen onGoToLogin={() => setScreen("login")} />
      ) : screen === "reset" ? (
        <ResetPasswordScreen onGoToLogin={() => setScreen("login")} />
      ) : screen === "landing" ? (
        <LandingScreen
          onGetStarted={() => setScreen("register")}
          onLogin={() => setScreen("login")}
        />
      ) : (
        <VerifyEmailScreen onGoToLogin={() => setScreen("login")} />
      )}
    </View>
  );
}
