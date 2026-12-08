import { useSyncExternalStore } from 'react';
import { Dimensions, Platform } from 'react-native';

import { Layout } from '@/constants/theme';

function subscribeToWindow(callback: () => void) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('resize', callback);
    return () => window.removeEventListener('resize', callback);
  }

  const subscription = Dimensions.addEventListener('change', callback);
  return () => subscription.remove();
}

function getWindowWidth() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.innerWidth;
  }

  return Dimensions.get('window').width;
}

function getServerWidth() {
  // A stable mobile-first snapshot keeps server markup and the first browser render identical.
  return 390;
}

export function useBreakpoint() {
  const width = useSyncExternalStore(subscribeToWindow, getWindowWidth, getServerWidth);
  return {
    width,
    isMobile: width < Layout.mobileBreakpoint,
    isCompact: width < Layout.compactBreakpoint,
  };
}
