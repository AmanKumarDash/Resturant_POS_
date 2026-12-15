import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell } from '@/components/app-shell';
import { AuthProvider } from '@/components/auth-state';
import { PosFlowProvider } from '@/components/pos-flow-state';
import { RestaurantSetupProvider } from '@/components/restaurant-setup-state';

export default function RootLayout() {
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
