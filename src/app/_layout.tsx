import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell } from '@/components/app-shell';
import { AuthProvider } from '@/components/auth-state';
import { PosFlowProvider } from '@/components/pos-flow-state';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PosFlowProvider>
          <AppShell />
        </PosFlowProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
