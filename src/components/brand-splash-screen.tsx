import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';

const SPLASH_BACKGROUND = '#222660';

export function BrandSplashScreen() {
  const logoEntry = useSharedValue(0);
  const glowPulse = useSharedValue(0);
  const orbitRotation = useSharedValue(0);
  const fadeOut = useSharedValue(1);

  useEffect(() => {
    logoEntry.value = withTiming(1, {
      duration: 720,
      easing: Easing.out(Easing.cubic),
    });
    glowPulse.value = withRepeat(
      withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    orbitRotation.value = withRepeat(
      withTiming(360, { duration: 5200, easing: Easing.linear }),
      -1,
      false,
    );
    fadeOut.value = withDelay(1480, withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }));
  }, [fadeOut, glowPulse, logoEntry, orbitRotation]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: fadeOut.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoEntry.value,
    transform: [
      { translateY: (1 - logoEntry.value) * 16 },
      { scale: 0.9 + logoEntry.value * 0.1 },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + glowPulse.value * 0.4,
    transform: [{ scale: 0.92 + glowPulse.value * 0.12 }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbitRotation.value}deg` }],
  }));
  const ruleStyle = useAnimatedStyle(() => ({
    opacity: logoEntry.value,
    transform: [{ scaleX: logoEntry.value }],
  }));

  return (
    <Animated.View
      accessibilityLabel="SMAKET SOLUTIONS restaurant POS"
      style={[styles.screen, screenStyle]}>
      <View style={styles.stage}>
        <Animated.View style={[styles.glow, glowStyle]} />
        <View style={styles.orbitSecondary} />
        <Animated.View style={[styles.orbit, orbitStyle]}>
          <View style={styles.orbitSpark} />
        </Animated.View>
        <Animated.View style={[styles.logoWrap, logoStyle]}>
          <Image
            accessibilityLabel="SMAKET SOLUTIONS logo"
            contentFit="contain"
            source={require('@/assets/images/smaket-logo.png')}
            style={styles.logo}
          />
        </Animated.View>
        <AppText style={styles.productName}>RESTAURANT POS</AppText>
        <Animated.View style={[styles.accentRule, ruleStyle]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SPLASH_BACKGROUND,
    overflow: 'hidden',
    zIndex: 10,
    elevation: 10,
  },
  stage: {
    width: '100%',
    maxWidth: 360,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 250,
    height: 130,
    borderRadius: 100,
    backgroundColor: 'rgba(244, 188, 55, 0.11)',
  },
  orbitSecondary: {
    position: 'absolute',
    width: '76%',
    height: 156,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    transform: [{ rotateZ: '-18deg' }],
  },
  orbit: {
    position: 'absolute',
    width: '92%',
    height: 210,
    alignItems: 'center',
    borderRadius: 120,
    borderWidth: 1,
    borderColor: 'rgba(244, 188, 55, 0.18)',
  },
  orbitSpark: {
    position: 'absolute',
    top: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F4BC37',
    shadowColor: '#F4BC37',
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 5,
  },
  logoWrap: {
    width: '90%',
    maxWidth: 300,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  productName: {
    marginTop: 18,
    color: '#E8C968',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
  },
  accentRule: {
    width: 112,
    height: 2,
    marginTop: 16,
    borderRadius: 1,
    backgroundColor: '#F4BC37',
  },
});
