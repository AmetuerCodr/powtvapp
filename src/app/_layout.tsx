import "../global.css";
import { useEffect } from "react";
import { SplashScreen, Stack } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { Platform } from "react-native";
import {
  useFonts,
  Sora_400Regular,
  Sora_600SemiBold,
  Sora_700Bold,
} from "@expo-google-fonts/sora";
import { SessionProvider, useSession } from "@/context/auth";

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { isLoading } = useSession();
  // Fonts load once here — registered app-wide, screens just use fontFamily strings.
  const [fontsLoaded] = useFonts({ Sora_400Regular, Sora_600SemiBold, Sora_700Bold });

  const ready = fontsLoaded && !isLoading;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Splash stays up until fonts + auth state are ready — no white flash.
  if (!ready) return null;

  return (
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#000" },
        }}
      >
        {/* Browsing remains public; keep auth routes available from Profile. */}
        <Stack.Screen name="(app)" />
        <Stack.Screen name="(auth)" />
      </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== "web") {
      void SystemUI.setBackgroundColorAsync("#000000").catch((error) => {
        console.warn("Could not set the app background color", error);
      });
    }
  }, []);

  return (
    <SessionProvider>
      {Platform.OS === "web" ? (
        <Head>
          <meta name="theme-color" content="#000000" />
        </Head>
      ) : null}
      <StatusBar style="light" />
      <RootNavigator />
    </SessionProvider>
  );
}
