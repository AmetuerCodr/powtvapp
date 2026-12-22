import { useEffect, useState } from "react";
import { useSession } from "@/context/auth";
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  TextInput,
  Image,
  TouchableOpacity,
  Pressable,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";
import AuthBackground from "@/components/auth-background";
const logo = require("../../../assets/images/pow-tv-fulllogo.png");

const GOLD = "#f5a100";
const CARD_BG = "#18181b";
const INPUT_BG = "#09090b";
const INPUT_BORDER = "#3f3f46";

export default function SignInScreen() {
  const { height } = useWindowDimensions();
  const compactLayout = height < 840;
  const { session, isRecovering, signUp } = useSession();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullname, setFullname] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (session && !isRecovering) router.replace("/(app)");
  }, [isRecovering, router, session]);

  type Status = "idle" | "submitting" | "error";

  async function handleSignUp(
    firstname: string,
    email: string,
    password: string,
  ) {
    setError("");
    setStatus("submitting");
    try {
      // context.signUp adds emailRedirectTo + throws on error
      await signUp(firstname, email, password);
      setStatus("idle");
      // Email not confirmed yet -> no session -> stay in (auth).
      // Send them to the "check your inbox" screen, passing the email.
      router.push({ pathname: "/(auth)/verify", params: { email } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
      setStatus("error");
    }
  }

  return (

    <SafeAreaView style={s.container}>
      <View style={s.bg}>
        <AuthBackground />
        <ScrollView
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          style={s.scroll}
        >
          {/* Logo */}
          <View style={[s.logoWrap, compactLayout && s.logoWrapCompact]}>
            <Image source={logo} style={s.logo} resizeMode="contain" />
          </View>

          {/* Card */}
          <View style={[s.card, compactLayout && s.cardCompact]}>
            <Text style={s.welcomeBack}>WELCOME IN</Text>
            <Text style={s.signInTitle}>Sign Up</Text>
            <Text style={s.subtitle}>Start your journey</Text>

            {/* Full Name */}
            <View style={s.inputRow}>
              <MaterialCommunityIcons
                name="account-box"
                size={20}
                color="#71717a"
                style={s.inputIcon}
              />
              <TextInput
                placeholder="John Doe"
                value={fullname}
                onChangeText={(newFullName) =>
                  setFullname(newFullName)
                }
                placeholderTextColor="#52525b"
                keyboardType="default"
                autoCapitalize="none"
                style={s.input}
              />
            </View>

            {/* Email */}
            <View style={s.inputRow}>
              <MaterialCommunityIcons
                name="email"
                size={20}
                color="#71717a"
                style={s.inputIcon}
              />
              <TextInput
                placeholder="email"
                value={email}
                onChangeText={(newEmail) => setEmail(newEmail.toLowerCase())}
                placeholderTextColor="#52525b"
                keyboardType="email-address"
                style={[s.input, { flex: 1 }]}
              />
            </View>

            {/* Password */}
            <View style={s.inputRow}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={20}
                color="#71717a"
                style={s.inputIcon}
              />
              <TextInput
                placeholder="password"
                value={password}
                onChangeText={(newPassword) => setPassword(newPassword)}
                placeholderTextColor="#52525b"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                style={[s.input, { flex: 1 }]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={s.eyeBtn}
              >
                <MaterialCommunityIcons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#71717a"
                />
              </Pressable>
            </View>

            {/* Continue */}
            <TouchableOpacity
              onPress={() =>
                handleSignUp(fullname, email.trim().toLowerCase(), password)
              }
              style={s.continueBtn}
              activeOpacity={0.85}
              disabled={status === "submitting"}
            >
              <Text style={s.continueBtnText}>
                {status === "submitting" ? "Creating..." : "Continue"}
              </Text>
            </TouchableOpacity>

            {status === "error" ? (
              <Text style={s.errorText}>{error}</Text>
            ) : null}

          </View>

          {/* Footer */}
          <View style={s.footer}>
            <Text style={s.footerText}>Have an Account?</Text>
            <Link href="/(auth)/login" style={s.footerLink}>
              Log In
            </Link>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  bg: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "space-between", paddingBottom: 24 },

  logoWrap: { alignItems: "center", paddingTop: 70 },
  logoWrapCompact: { paddingTop: 32 },
  logo: { width: 320, height: 180 },

  card: {
    width: "88%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: CARD_BG,
    borderRadius: 24,
    padding: 24,
    marginTop: 32,
  },
  cardCompact: { marginTop: 24 },

  welcomeBack: {
    fontFamily: "Sora_600SemiBold",
    fontSize: 11,
    letterSpacing: 2,
    color: GOLD,
    marginBottom: 6,
  },
  signInTitle: {
    fontFamily: "Sora_700Bold",
    fontSize: 28,
    color: "#fafafa",
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: "Sora_400Regular",
    fontSize: 13,
    color: "#71717a",
    marginBottom: 24,
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: INPUT_BG,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 12,
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: "Sora_400Regular",
    fontSize: 14,
    color: "#fafafa",
  },
  eyeBtn: { padding: 4 },

  forgot: {
    fontFamily: "Sora_400Regular",
    fontSize: 12,
    color: GOLD,
    textAlign: "right",
    marginBottom: 20,
    letterSpacing: 0.5,
  },

  continueBtn: {
    backgroundColor: GOLD,
    borderRadius: 12,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  continueBtnText: {
    fontFamily: "Sora_700Bold",
    fontSize: 15,
    color: "#fafafa",
  },
  errorText: {
    fontFamily: "Sora_400Regular",
    fontSize: 13,
    color: "#b45309",
    textAlign: "center",
    marginBottom: 8,
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
    gap: 7,
  },
  footerText: {
    fontFamily: "Sora_400Regular",
    fontSize: 14,
    color: "#a1a1aa",
  },
  footerLink: {
    fontFamily: "Sora_600SemiBold",
    fontSize: 15,
    color: GOLD,
  },
});
