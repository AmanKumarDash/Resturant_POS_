import { SectionScreen } from '@/components/section-screen';

export default function RestaurantPage() {
  return <SectionScreen title="Restaurant" description="Manage restaurant details and locations." icon="storefront" iosIcon="building.2.fill" value="The Golden Fork" note="Indiranagar, Bengaluru" items={['Restaurant profile', 'Opening hours · 11:00 AM–11:00 PM', 'Add or manage restaurant locations']} />;
}
