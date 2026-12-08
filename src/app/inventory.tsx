import { SectionScreen } from '@/components/section-screen';

export default function InventoryPage() {
  return <SectionScreen title="Inventory" description="Keep an eye on ingredients and stock levels." icon="inventory_2" iosIcon="shippingbox.fill" value="4 items running low" note="Review stock before the dinner shift" items={['Paneer · 2.4 kg remaining', 'Coffee beans · 1.8 kg remaining', 'Dosa batter · 6.2 litres remaining']} />;
}
