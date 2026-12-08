import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell } from '@/components/app-shell';
import { PosFlowProvider } from '@/components/pos-flow-state';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PosFlowProvider>
        <AppShell />
      </PosFlowProvider>
    </SafeAreaProvider>
  );
}
