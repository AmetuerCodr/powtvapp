import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { StyleSheet, View } from "react-native";
import { useId } from "react";

/** Smooth vector backdrop for account screens, sized to the current viewport. */
export default function AuthBackground() {
  const gradientPrefix = `auth-${useId().replace(/:/g, "")}`;
  const baseId = `${gradientPrefix}-base`;
  const amberId = `${gradientPrefix}-amber`;
  const depthId = `${gradientPrefix}-depth`;
  const fuchsiaId = `${gradientPrefix}-fuchsia`;
  const fuchsiaGlowId = `${gradientPrefix}-fuchsia-glow`;
  const amberGlowId = `${gradientPrefix}-amber-glow`;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={baseId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#09090b" />
            <Stop offset="0.52" stopColor="#18181b" />
            <Stop offset="1" stopColor="#09090b" />
          </LinearGradient>
          <LinearGradient id={amberId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#451a03" />
            <Stop offset="0.55" stopColor="#b45309" />
            <Stop offset="1" stopColor="#f5a100" />
          </LinearGradient>
          <LinearGradient id={depthId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#09090b" />
            <Stop offset="0.58" stopColor="#18181b" />
            <Stop offset="0.82" stopColor="#451a03" />
            <Stop offset="1" stopColor="#09090b" />
          </LinearGradient>
          <LinearGradient id={fuchsiaId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#4a044e" />
            <Stop offset="0.55" stopColor="#a21caf" />
            <Stop offset="1" stopColor="#d946ef" />
          </LinearGradient>
          <RadialGradient id={fuchsiaGlowId} cx="25%" cy="30%" r="72%">
            <Stop offset="0" stopColor="#a21caf" stopOpacity="0.42" />
            <Stop offset="0.58" stopColor="#4a044e" stopOpacity="0.3" />
            <Stop offset="1" stopColor="#09090b" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={amberGlowId} cx="82%" cy="72%" r="68%">
            <Stop offset="0" stopColor="#f5a100" stopOpacity="0.24" />
            <Stop offset="0.48" stopColor="#b45309" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#09090b" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="1600" height="1000" fill={`url(#${baseId})`} />
        <Rect width="1600" height="1000" fill={`url(#${fuchsiaGlowId})`} />
        <Rect width="1600" height="1000" fill={`url(#${amberGlowId})`} />
        <Path d="M-180 820C90 540 330 525 565 650S965 900 1195 630 1530 290 1790 390V1100H-180Z" fill={`url(#${depthId})`} />
        <Path d="M-180 820C90 540 330 525 565 650S965 900 1195 630 1530 290 1790 390" fill="none" stroke={`url(#${amberId})`} strokeWidth="3" />
        <Path d="M-120 155C185 335 390 340 625 190S1080-10 1290 150 1515 330 1740 240" fill="none" stroke="#3f3f46" strokeWidth="2" />
        <Path d="M-150 215C170 395 400 395 650 245S1080 55 1305 205 1530 385 1760 295" fill="none" stroke="#27272a" strokeWidth="2" />
        <Path d="M1050 1010C1170 755 1345 690 1515 760S1710 900 1810 805" fill="none" stroke={`url(#${fuchsiaId})`} strokeWidth="2" />
        <Path d="M960 1040C1110 805 1310 745 1490 815S1700 950 1820 865" fill="none" stroke={`url(#${fuchsiaId})`} strokeWidth="1.5" />
      </Svg>
    </View>
  );
}