import type { User } from "@supabase/supabase-js";
import { StyleSheet, Text, View } from "react-native";

const AVATAR_COLORS = [
  "#A78BFA",
  "#38BDF8",
  "#34D399",
  "#FBBF24",
  "#FB7185",
  "#F472B6",
  "#818CF8",
  "#A3E635",
];

export default function ProfileAvatar({ user, size }: { user: User; size: number }) {
  const metadata = user.user_metadata;
  const name = [
    metadata.first_name,
    metadata.given_name,
    metadata.full_name,
    metadata.name,
    user.email,
  ].find((value): value is string => typeof value === "string" && value.trim().length > 0);
  const [initial] = Array.from(name?.trim().toUpperCase() || "?");
  // Assign a color from the account ID so it stays consistent across screens and sessions.
  const colorSeed = Array.from(user.id).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0,
  );
  const backgroundColor = AVATAR_COLORS[colorSeed % AVATAR_COLORS.length];

  return (
    <View
      aria-hidden
      style={[styles.circle, { backgroundColor, borderRadius: size / 2, height: size, width: size }]}
    >
      <Text allowFontScaling={false} style={[styles.initial, { fontSize: size / 2 }]}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  initial: { color: "#18181B", fontFamily: "Sora_700Bold", includeFontPadding: false },
});
