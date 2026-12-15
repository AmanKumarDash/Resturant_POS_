import { useFonts } from 'expo-font';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell } from '@/components/app-shell';
import { AuthProvider } from '@/components/auth-state';
import { PosFlowProvider } from '@/components/pos-flow-state';
import { RestaurantSetupProvider } from '@/components/restaurant-setup-state';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(
    Platform.OS === 'web' ? { Inter: require('../../assets/fonts/Inter-Variable.ttf') } : {},
  );

  if (fontError) throw fontError;
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RestaurantSetupProvider>
          <PosFlowProvider>
            <AppShell />
          </PosFlowProvider>
        </RestaurantSetupProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
