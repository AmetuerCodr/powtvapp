import type { User } from "@supabase/supabase-js";

export const PROFILE_AVATAR_COLORS = [
  { name: "Lavender", value: "#A78BFA" },
  { name: "Sky blue", value: "#38BDF8" },
  { name: "Mint", value: "#34D399" },
  { name: "Amber", value: "#FBBF24" },
  { name: "Coral", value: "#FB7185" },
  { name: "Pink", value: "#F472B6" },
  { name: "Periwinkle", value: "#818CF8" },
  { name: "Lime", value: "#A3E635" },
] as const;

export type ProfileAvatarColor = (typeof PROFILE_AVATAR_COLORS)[number]["value"];

export function getProfileAvatarColor(user: User): ProfileAvatarColor {
  const saved = PROFILE_AVATAR_COLORS.find(({ value }) => value === user.user_metadata.avatar_color);
  if (saved) return saved.value;

  // Keep the original account-based color until the user chooses one.
  const colorSeed = Array.from(user.id).reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0,
  );
  return PROFILE_AVATAR_COLORS[colorSeed % PROFILE_AVATAR_COLORS.length].value;
}
