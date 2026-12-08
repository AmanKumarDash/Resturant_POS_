import { SectionScreen } from '@/components/section-screen';

export default function OnlineOrdersPage() {
  return <SectionScreen title="Online orders" description="Follow incoming orders from every delivery channel." icon="shopping_bag" iosIcon="bag.fill" value="18 orders today" note="3 orders need attention" items={['Order #ORD-2481 · Preparing · Swiggy', 'Order #ORD-2480 · Ready for pickup · Direct', 'Order #ORD-2479 · Delivered · Zomato']} />;
}
