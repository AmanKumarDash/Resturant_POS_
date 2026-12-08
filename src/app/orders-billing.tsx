import { SectionScreen } from '@/components/section-screen';

export default function OrdersBillingPage() {
  return <SectionScreen title="Orders & billing" description="Review receipts, open bills and completed transactions." icon="receipt_long" iosIcon="receipt" value="522 bills matched" note="9 bills need a quick review" items={['Open bills · 7 awaiting payment', 'Bills matched · 522 today', 'Unmatched bills · 9 to review']} />;
}
