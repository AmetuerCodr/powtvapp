import { Tabs, Link, useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Home from "@/components/icons/Home";
import Search from "@/components/icons/Search";
import Watch from "@/components/icons/Watch";
import Library from "@/components/icons/Library";
import Profile from "@/components/icons/Profile";
import ProfileAvatar from "@/components/profile-avatar";
import { useSession } from "@/context/auth";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
    }
  }
})


// Logo is 56 tall + 8 padding in headerTitleContainerStyle — a 48 row clips it.
const HEADER_ROW = 64; // logo row height (dp) below the status bar

const desktopLinks = [
  { label: "Home", href: "/(app)" as const, path: "/", icon: "home-variant-outline" },
  { label: "Explore", href: "/(app)/explore" as const, path: "/explore", icon: "compass-outline" },
  { label: "Shorts", href: "/(app)/watch" as const, path: "/watch", icon: "play-box-multiple-outline" },
  { label: "Library", href: "/(app)/library" as const, path: "/library", icon: "playlist-play" },
  { label: "Profile", href: "/(app)/profile" as const, path: "/profile", icon: "account-circle-outline" },
] as const;

function DesktopHeader() {
  const { session } = useSession();
  const [query, setQuery] = useState("");
  const { q } = useGlobalSearchParams<{ q?: string }>();
  const router = useRouter();

  // Reflect an explore search that arrived by deep link / back button.
  useEffect(() => {
    setQuery(typeof q === "string" ? q : "");
  }, [q]);

  const submitSearch = () => {
    const value = query.trim();
    if (value) {
      router.push({ pathname: "/(app)/explore", params: { q: value } });
    } else {
      router.push("/(app)/explore");
    }
  };

  return (
    <View style={styles.desktopHeader}>
      <View style={styles.brandSlot}>
        <Image
          source={require("../../../assets/images/pow-tv-logo-trimmed.png")}
          style={styles.desktopLogo}
          contentFit="contain"
        />
      </View>
      <View style={styles.searchSlot}>
        <View style={styles.desktopSearch}>
          <TextInput
            accessibilityLabel="Search videos"
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            placeholder="Search"
            placeholderTextColor="#a1a1aa"
            returnKeyType="search"
            style={styles.desktopSearchInput}
            value={query}
          />
          <Pressable
            accessibilityLabel="Submit search"
            accessibilityRole="button"
            onPress={submitSearch}
            style={styles.desktopSearchButton}
          >
            <MaterialCommunityIcons name="magnify" size={22} color="#fafafa" />
          </Pressable>
        </View>
      </View>
      <View style={styles.headerProfileSlot}>
        <Link href="/(app)/profile" asChild>
          <Pressable
            accessibilityLabel={session ? "Open profile" : "Log in or create an account"}
            accessibilityRole="link"
            style={styles.headerProfileButton}
          >
            {session ? (
              <ProfileAvatar user={session.user} size={27} />
            ) : (
              <MaterialCommunityIcons name="account-plus-outline" size={27} color="#fafafa" />
            )}
            <Text style={styles.headerProfileLabel}>{session ? "Profile" : "Log in"}</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

function DesktopSidebar() {
  const pathname = usePathname();
  const { session } = useSession();

  return (
    <View accessibilityLabel="Primary navigation" style={styles.desktopSidebar}>
      {desktopLinks.map((item) => {
        const selected = item.path === "/"
          ? pathname === "/"
          : pathname.startsWith(item.path);

        return (
          <Link href={item.href} key={item.label} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityState={{ selected }}
              style={StyleSheet.flatten([styles.sidebarLink, selected && styles.sidebarLinkSelected])}
            >
            {item.path === "/profile" && session ? (
              <ProfileAvatar user={session.user} size={23} />
            ) : (
              <MaterialCommunityIcons
                name={item.icon}
                size={23}
                color={selected ? "#f5a100" : "#e4e4e7"}
              />
            )}
            <Text
              style={[
                styles.sidebarLabel,
                selected && styles.sidebarLabelSelected,
              ]}
            >
              {item.label}
              </Text>
          </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

export default function AppTabs() {
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === "web" && width >= 1024;
  return (
     <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
    <View style={styles.appShell}>
      {isDesktopWeb ? <DesktopHeader /> : null}
      <View style={isDesktopWeb ? styles.desktopBody : styles.mobileBody}>
        {isDesktopWeb ? <DesktopSidebar /> : null}
        <View style={styles.tabNavigator}>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#FFFFFF",
        tabBarInactiveTintColor: "#6B7280",
        tabBarStyle: isDesktopWeb
          ? { display: "none" }
          : { backgroundColor: "#18181B", borderTopWidth: 0 },
        sceneStyle: { backgroundColor: "#000" },
        headerShown: false,
        headerTintColor: "#FFFFFF",
      }}
    >
      <Tabs.Screen
        name="index"
            options={{
              headerShown: !isDesktopWeb,
              headerStyle: { backgroundColor: "#000", height: insets.top + HEADER_ROW, },
              headerStatusBarHeight: insets.top,
              headerTitleAlign: 'center',
              headerTitleContainerStyle: { marginHorizontal: 12, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 },
              headerTitle: () => (
                <Image
                  source={require('../../../assets/images/pow-tv-logo-trimmed.png')}
                  style={{ width: 156, height: 56 }}
                  contentFit="contain"
                />
            ),
          headerRight: () => (
            <Link href="/(app)/profile" asChild>
              <Pressable accessibilityLabel="Open account" accessibilityRole="link" style={styles.mobileAccountButton}>
                {session ? (
                  <ProfileAvatar user={session.user} size={25} />
                ) : (
                  <MaterialCommunityIcons name="account-circle-outline" size={25} color="#fafafa" />
                )}
              </Pressable>
            </Link>
          ),
          title: "Home",

          // tabBarStyle: { display: "none" },
          tabBarIcon: ({ color, size }) => (
            <Home width={size} height={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size }) => (
            <Search width={size} height={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="watch"
        options={{
          title: "Shorts",
          tabBarIcon: ({ color, size }) => (
            <Watch width={size} height={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color, size }) => (
            <Library width={size} height={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ size }) => session
            ? <ProfileAvatar user={session.user} size={size} />
            : <Profile width={size} height={size} />,
        }}
      />

        <Tabs.Screen
          name="category"
          options={{
            href: null,
            headerShown: !isDesktopWeb,
            headerStyle: { backgroundColor: "#000" },
            title: "Browse",
          }}
        />
        <Tabs.Screen
          name="guest-creators"
          options={{
            href: null,
            headerShown: !isDesktopWeb,
            headerStyle: { backgroundColor: "#000" },
            title: "Guest Creators",
          }}
        />
        <Tabs.Screen name="video" options={{ href: null, headerShown: false, }} />
        <Tabs.Screen name="playlist" options={{ href: null, headerShown: false }} />
      </Tabs>
        </View>
      </View>
    </View>
      </QueryClientProvider>
     </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  appShell: { flex: 1, backgroundColor: "#09090b" },
  mobileBody: { flex: 1 },
  desktopBody: { flex: 1, flexDirection: "row", minHeight: 0 },
  tabNavigator: { flex: 1, minWidth: 0 },
  desktopHeader: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#09090b",
    borderBottomWidth: 1,
    borderBottomColor: "#27272a",
  },
  brandSlot: { width: 216, paddingLeft: 22 },
  desktopLogo: { width: 142, height: 44 },
  searchSlot: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 24,
  },
  desktopSearch: {
    width: "100%",
    maxWidth: 640,
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#3f3f46",
    borderRadius: 24,
    backgroundColor: "#18181b",
  },
  desktopSearchInput: {
    flex: 1,
    minWidth: 0,
    height: 42,
    paddingHorizontal: 18,
    color: "#fafafa",
    fontFamily: "Sora_400Regular",
    fontSize: 14,
  },
  desktopSearchButton: {
    width: 58,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderLeftWidth: 1,
    borderLeftColor: "#3f3f46",
    backgroundColor: "#27272a",
  },
  headerProfileSlot: {
    width: 216,
    alignItems: "flex-end",
    paddingRight: 24,
  },
  headerProfileButton: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  headerProfileLabel: { color: "#fafafa", fontFamily: "Sora_600SemiBold", fontSize: 13, marginLeft: 8 },
  mobileAccountButton: { marginRight: 16, padding: 6 },
  desktopSidebar: {
    flexDirection: "column",
    justifyContent: "flex-start",
    width: 216,
    paddingTop: 16,
    paddingHorizontal: 12,
    borderRightWidth: 1,
    borderRightColor: "#27272a",
    backgroundColor: "#09090b",
  },
  sidebarLink: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  sidebarLinkSelected: { backgroundColor: "#27272a" },
  sidebarLabel: {
    color: "#e4e4e7",
    fontFamily: "Sora_400Regular",
    fontSize: 13,
  },
  sidebarLabelSelected: {
    color: "#fafafa",
    fontFamily: "Sora_600SemiBold",
  },
});
