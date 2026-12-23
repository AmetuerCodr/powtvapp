import type { User } from "@supabase/supabase-js";
import { StyleSheet, Text, View } from "react-native";

import { getProfileAvatarColor } from "@/utils/profileAvatar";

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
  const backgroundColor = getProfileAvatarColor(user);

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
