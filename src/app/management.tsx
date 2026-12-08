import { SectionScreen } from '@/components/section-screen';

export default function ManagementPage() {
  return <SectionScreen title="Entity management" description="Manage the people, locations and service areas in your workspace." icon="account_tree" iosIcon="person.3.fill" value="3 workspace entities" note="Restaurant and team are up to date" items={['Restaurant locations · 1', 'Team members · 8', 'Service areas · 4']} />;
}
