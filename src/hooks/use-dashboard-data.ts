export type DashboardMetric = {
  label: string;
  value: string;
  change: string;
  icon: string;
  tone: 'blue' | 'yellow' | 'green' | 'purple';
};

export function useDashboardData() {
  const metrics: DashboardMetric[] = [
    { label: 'Total revenue', value: '₹ 48,290', change: '+12.8%', icon: 'payments', tone: 'blue' },
    { label: 'Orders today', value: '184', change: '+8.2%', icon: 'receipt_long', tone: 'yellow' },
    { label: 'Avg. order value', value: '₹ 263', change: '+4.6%', icon: 'trending_up', tone: 'green' },
    { label: 'Active tables', value: '12 / 18', change: '6 available', icon: 'table_restaurant', tone: 'purple' },
  ];

  const sales = [
    { day: 'Mon', value: 48 }, { day: 'Tue', value: 67 }, { day: 'Wed', value: 55 },
    { day: 'Thu', value: 78 }, { day: 'Fri', value: 61 }, { day: 'Sat', value: 94 }, { day: 'Sun', value: 72 },
  ];

  const orders = [
    { id: '#ORD-2481', customer: 'Aarav Sharma', items: '2 items', time: '12:42 PM', amount: '₹ 540', status: 'Preparing' },
    { id: '#ORD-2480', customer: 'Priya Mehta', items: '3 items', time: '12:36 PM', amount: '₹ 820', status: 'Ready' },
    { id: '#ORD-2479', customer: 'Kabir Patel', items: '1 item', time: '12:28 PM', amount: '₹ 260', status: 'Served' },
  ];

  return { metrics, sales, orders };
}
