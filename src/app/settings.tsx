import { SectionScreen } from '@/components/section-screen';

export default function SettingsPage() {
  return <SectionScreen title="Settings" description="Manage your restaurant and team preferences." icon="settings" iosIcon="gearshape.fill" value="The Golden Fork" note="Indiranagar, Bengaluru" items={['Restaurant profile and opening hours', 'Team members and access', 'Receipt and tax preferences']} />;
}
