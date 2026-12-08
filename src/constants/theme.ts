import '@/global.css';
import { Platform } from 'react-native';

export const Colors = {
  brand: '#2368E8',
  brandDark: '#174CB5',
  brandSoft: '#EAF1FF',
  accent: '#F4BC37',
  accentSoft: '#FFF5D9',
  ink: '#17233B',
  muted: '#718096',
  canvas: '#F5F7FB',
  surface: '#FFFFFF',
  border: '#E9EDF4',
  green: '#1F9D73',
  greenSoft: '#E6F7F1',
  red: '#D85B5B',
  redSoft: '#FFF0EE',
  sidebar: '#14213B',
  sidebarMuted: '#A8B5CA',
  light: {
    text: '#17233B', background: '#F5F7FB', backgroundElement: '#FFFFFF',
    backgroundSelected: '#EAF1FF', textSecondary: '#718096',
  },
  dark: {
    text: '#FFFFFF', background: '#101827', backgroundElement: '#1B2638',
    backgroundSelected: '#263A5E', textSecondary: '#A8B5CA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;
export const Fonts = {
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'sans-serif',
  }) ?? 'sans-serif',
  serif: 'serif',
  rounded: Platform.select({ ios: 'System', android: 'sans-serif-rounded', default: 'sans-serif' }) ?? 'sans-serif',
  mono: 'monospace',
} as const;

export const FontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const Typography = {
  caption: 12,
  label: 13,
  body: 15,
  bodyLarge: 16,
  sectionTitle: 18,
  pageTitle: 28,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  eight: 32,
  ten: 40,
} as const;

export const Layout = {
  sidebarWidth: 248,
  compactSidebarWidth: 72,
  headerHeight: 76,
  contentMaxWidth: 1600,
  mobileBreakpoint: 720,
  compactBreakpoint: 1280,
} as const;

export const BottomTabInset = 80;
export const MaxContentWidth = Layout.contentMaxWidth;
