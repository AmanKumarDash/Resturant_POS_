import { SectionScreen } from '@/components/section-screen';

export default function ConfigurationPage() {
  return <SectionScreen title="Configuration" description="Set up billing, tax and service preferences." icon="tune" iosIcon="slider.horizontal.3" value="All systems operational" note="Last settings update · Today" items={['Taxes and service charges', 'Receipt and billing preferences', 'Payment methods and terminals']} />;
}
