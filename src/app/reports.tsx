import { SectionScreen } from '@/components/section-screen';

export default function ReportsPage() {
  return <SectionScreen title="Reports" description="Understand sales, service and menu performance." icon="bar_chart" iosIcon="chart.bar.fill" value="₹ 2,84,650 this week" note="Revenue is up 9.4% this week" items={['Daily sales summary', 'Payment method breakdown', 'Top selling menu items']} />;
}
