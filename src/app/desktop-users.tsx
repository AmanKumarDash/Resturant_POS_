import { SectionScreen } from '@/components/section-screen';

export default function DesktopUsersPage() {
  return <SectionScreen title="Desktop billing users" description="Manage the team members who can use desktop billing." icon="desktop_windows" iosIcon="desktopcomputer" value="8 team members" note="6 members are currently active" items={['Ananya Shah · Owner', 'Rohan Das · Manager', 'Meera Nair · Cashier']} />;
}
