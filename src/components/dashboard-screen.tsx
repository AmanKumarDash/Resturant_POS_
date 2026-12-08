import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { Colors, Layout } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useDashboardData } from '@/hooks/use-dashboard-data';

const symbolNames: Record<string, string> = {
  payments: 'creditcard.fill', table_restaurant: 'tablecells', receipt_long: 'receipt',
  trending_up: 'chart.line.uptrend.xyaxis', calendar_month: 'calendar', more_horiz: 'ellipsis',
  arrow_forward: 'arrow.right', coffee: 'cup.and.saucer.fill', lunch_dining: 'fork.knife',
  local_pizza: 'circle.grid.2x2.fill',
};

function Icon({ name, color, size = 18 }: { name: string; color: string; size?: number }) {
  return <SymbolView name={{ ios: symbolNames[name] ?? name, android: name, web: name } as SymbolViewProps['name']} tintColor={color} size={size} />;
}

export function DashboardScreen() {
  const { isMobile } = useBreakpoint();
  const { metrics, sales, orders } = useDashboardData();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, isMobile && styles.contentMobile]} showsVerticalScrollIndicator={false}>
      <View style={styles.pageHeading}>
        <View><Text style={styles.eyebrow}>YOUR RESTAURANT AT A GLANCE</Text><Text style={[styles.pageTitle, isMobile && styles.pageTitleMobile]}>Good afternoon, Ananya <Text style={styles.wave}>✦</Text></Text><Text style={styles.pageSubtitle}>Here&apos;s what&apos;s happening at your restaurant today.</Text></View>
        <View style={styles.datePill}><Icon name="calendar_month" color={Colors.brand} size={16} /><Text style={styles.dateText}>Today</Text></View>
      </View>

      <View style={[styles.metricGrid, isMobile && styles.metricGridMobile]}>
        {metrics.map((item) => {
          const tone = { blue: [Colors.brandSoft, Colors.brand], yellow: [Colors.accentSoft, '#BD8B14'], green: [Colors.greenSoft, Colors.green], purple: ['#F0EBFF', '#7956C8'] }[item.tone];
          return <View key={item.label} style={[styles.metricCard, isMobile && styles.metricCardMobile]}>
            <View style={styles.metricTop}><View style={[styles.metricIcon, { backgroundColor: tone[0] }]}><Icon name={item.icon} color={tone[1]} size={19} /></View><View style={[styles.metricBadge, item.label === 'Active tables' && styles.neutralBadge]}><Text style={[styles.metricBadgeText, item.label === 'Active tables' && styles.neutralBadgeText]}>{item.label === 'Active tables' ? 'LIVE' : `↗ ${item.change}`}</Text></View></View>
            <Text style={styles.metricLabel}>{item.label}</Text><Text style={styles.metricValue}>{item.value}</Text>
            <Text style={styles.metricFoot}>{item.label === 'Active tables' ? '6 tables ready to seat' : 'vs. yesterday'}</Text>
          </View>;
        })}
      </View>

      <View style={[styles.primaryGrid, isMobile && styles.primaryGridMobile]}>
        <View style={styles.panel}>
          <View style={styles.panelHeading}><View><Text style={styles.panelTitle}>Sales overview</Text><Text style={styles.panelSubtitle}>Your revenue this week</Text></View><View style={styles.periodPill}><Text style={styles.periodText}>This week</Text><Icon name="expand_more" color={Colors.muted} size={15} /></View></View>
          <View style={styles.chartLegend}><View style={styles.legendDot} /><Text style={styles.legendText}>Revenue</Text><Text style={styles.chartTotal}>₹ 2,84,650</Text><Text style={styles.chartChange}>+9.4%</Text></View>
          <View style={styles.chart}>
            <View style={styles.axisLabels}><Text style={styles.axisText}>₹50k</Text><Text style={styles.axisText}>₹35k</Text><Text style={styles.axisText}>₹20k</Text><Text style={styles.axisText}>₹5k</Text></View>
            <View style={styles.barsArea}>
              {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.gridLine, { bottom: `${i * 31}%` }]} />)}
              {sales.map((point, index) => <View key={point.day} style={styles.barColumn}><View style={[styles.bar, { height: `${point.value}%`, backgroundColor: index === 5 ? Colors.brand : '#CBD9F5' }]} /><Text style={[styles.axisText, index === 5 && styles.axisActive]}>{point.day}</Text></View>)}
            </View>
          </View>
        </View>

        <View style={styles.panel}>
          <View style={styles.panelHeading}><View><Text style={styles.panelTitle}>Popular items</Text><Text style={styles.panelSubtitle}>Top picks this week</Text></View><Icon name="more_horiz" color={Colors.muted} size={20} /></View>
          <View style={styles.popularList}>
            {[
              { name: 'Masala Dosa', category: 'South Indian', count: '128 sold', icon: 'lunch_dining', color: '#F4BC37', bg: '#FFF5D9' },
              { name: 'Paneer Tikka', category: 'Starters', count: '96 sold', icon: 'local_pizza', color: '#E57B49', bg: '#FFF0E8' },
              { name: 'Filter Coffee', category: 'Beverages', count: '84 sold', icon: 'coffee', color: '#855E42', bg: '#F4EEE9' },
            ].map((item, index) => <View key={item.name} style={styles.popularItem}><Text style={styles.rank}>{String(index + 1).padStart(2, '0')}</Text><View style={[styles.foodIcon, { backgroundColor: item.bg }]}><Icon name={item.icon} color={item.color} size={19} /></View><View style={styles.foodCopy}><Text style={styles.foodName}>{item.name}</Text><Text style={styles.foodCategory}>{item.category}</Text></View><Text style={styles.foodCount}>{item.count}</Text></View>)}
          </View>
          <View style={styles.popularFooter}><Text style={styles.popularFooterText}>See full menu performance</Text><Icon name="arrow_forward" color={Colors.brand} size={15} /></View>
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeading}><View><Text style={styles.panelTitle}>Recent orders</Text><Text style={styles.panelSubtitle}>Keep track of your latest orders</Text></View><Text style={styles.linkText}>View all orders  →</Text></View>
        {!isMobile && <View style={styles.orderHeader}><Text style={[styles.orderColumn, styles.orderCustomer]}>ORDER</Text><Text style={[styles.orderColumn, styles.orderItems]}>ITEMS</Text><Text style={[styles.orderColumn, styles.orderTime]}>TIME</Text><Text style={[styles.orderColumn, styles.orderAmount]}>AMOUNT</Text><Text style={[styles.orderColumn, styles.orderStatus]}>STATUS</Text></View>}
        {orders.map((order) => <View key={order.id} style={[styles.orderRow, isMobile && styles.orderRowMobile]}>
          <View style={[styles.orderCustomer, styles.orderCustomerRow]}><View style={styles.orderAvatar}><Text style={styles.orderAvatarText}>{order.customer.split(' ').map((part) => part[0]).join('')}</Text></View><View><Text style={styles.orderName}>{order.customer}</Text><Text style={styles.orderId}>{order.id}</Text></View></View>
          {!isMobile && <Text style={[styles.orderValue, styles.orderItems]}>{order.items}</Text>}
          <Text style={[styles.orderValue, styles.orderTime]}>{isMobile ? `${order.time} · ${order.items}` : order.time}</Text><Text style={[styles.orderValue, styles.orderAmount]}>{order.amount}</Text>
          <View style={[styles.orderStatus, styles.statusWrap]}><View style={[styles.statusDot, { backgroundColor: order.status === 'Ready' ? Colors.green : order.status === 'Served' ? Colors.brand : Colors.accent }]} /><Text style={styles.statusText}>{order.status}</Text></View>
        </View>)}
      </View>
      <Text style={styles.footerNote}>Bistroly POS · All systems operational</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.canvas }, content: { width: '100%', maxWidth: Layout.contentMaxWidth, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 27, paddingBottom: 34, gap: 20 }, contentMobile: { paddingHorizontal: 16, paddingTop: 21, paddingBottom: 25, gap: 14 },
  pageHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 1 }, eyebrow: { color: Colors.brand, fontSize: 11, letterSpacing: 1.2, fontWeight: '800', marginBottom: 7 }, pageTitle: { color: Colors.ink, fontSize: 27, lineHeight: 34, fontWeight: '800', letterSpacing: -0.4 }, pageTitleMobile: { fontSize: 23, lineHeight: 29 }, wave: { color: Colors.accent, fontSize: 22 }, pageSubtitle: { color: Colors.muted, fontSize: 14, marginTop: 5 },
  datePill: { height: 40, paddingHorizontal: 12, borderRadius: 9, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', gap: 8 }, dateText: { color: Colors.ink, fontSize: 13, fontWeight: '600' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 }, metricGridMobile: { gap: 10 }, metricCard: { flexGrow: 1, flexBasis: 0, minWidth: 185, backgroundColor: Colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border }, metricCardMobile: { minWidth: '47%', padding: 13, borderRadius: 13 }, metricTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, metricIcon: { width: 37, height: 37, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, metricBadge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20, backgroundColor: Colors.greenSoft }, metricBadgeText: { color: Colors.green, fontSize: 10, fontWeight: '800' }, neutralBadge: { backgroundColor: Colors.brandSoft }, neutralBadgeText: { color: Colors.brand }, metricLabel: { color: Colors.muted, fontSize: 13, fontWeight: '600', marginTop: 14 }, metricValue: { color: Colors.ink, fontSize: 27, fontWeight: '800', letterSpacing: -0.4, marginTop: 4 }, metricFoot: { color: '#8793A5', fontSize: 12, marginTop: 4 },
  primaryGrid: { flexDirection: 'row', gap: 15, alignItems: 'stretch' }, primaryGridMobile: { flexDirection: 'column', gap: 13 }, panel: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 14, padding: 17, flex: 1, minWidth: 0 }, panelHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, panelTitle: { color: Colors.ink, fontSize: 16, fontWeight: '800' }, panelSubtitle: { color: Colors.muted, fontSize: 12, marginTop: 4 }, periodPill: { height: 32, borderRadius: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 5 }, periodText: { color: Colors.ink, fontSize: 12, fontWeight: '600' },
  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18 }, legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.brand }, legendText: { color: Colors.muted, fontSize: 12 }, chartTotal: { color: Colors.ink, fontSize: 16, fontWeight: '800', marginLeft: 8 }, chartChange: { color: Colors.green, fontSize: 11, fontWeight: '700', marginLeft: 2 }, chart: { flexDirection: 'row', height: 150, marginTop: 14 }, axisLabels: { width: 44, justifyContent: 'space-between', paddingBottom: 20 }, axisText: { color: '#8793A5', fontSize: 10, textAlign: 'center' }, barsArea: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingBottom: 20, position: 'relative' }, gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F2F6' }, barColumn: { height: '100%', width: '10%', alignItems: 'center', justifyContent: 'flex-end', gap: 7, zIndex: 1 }, bar: { width: 18, maxWidth: '70%', borderTopLeftRadius: 5, borderTopRightRadius: 5 }, axisActive: { color: Colors.brand, fontWeight: '800' },
  popularList: { marginTop: 13 }, popularItem: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomColor: '#F0F2F6', borderBottomWidth: 1 }, rank: { color: '#8793A5', width: 20, fontSize: 10, fontWeight: '700' }, foodIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, foodCopy: { flex: 1 }, foodName: { color: Colors.ink, fontSize: 13, fontWeight: '700' }, foodCategory: { color: Colors.muted, fontSize: 11, marginTop: 3 }, foodCount: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, popularFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 13 }, popularFooterText: { color: Colors.brand, fontSize: 12, fontWeight: '700' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: Colors.ink, fontSize: 16, fontWeight: '800' }, linkText: { color: Colors.brand, fontSize: 12, fontWeight: '700' }, orderHeader: { height: 37, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: Colors.border, marginTop: 10 }, orderColumn: { color: '#8793A5', fontSize: 11, fontWeight: '700' }, orderCustomer: { flex: 2 }, orderItems: { flex: 1 }, orderTime: { flex: 1.15 }, orderAmount: { flex: 0.85 }, orderStatus: { flex: 1 }, orderRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', borderBottomColor: '#F0F2F6', borderBottomWidth: 1 }, orderCustomerRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, orderAvatar: { width: 34, height: 34, borderRadius: 10, backgroundColor: Colors.brandSoft, alignItems: 'center', justifyContent: 'center' }, orderAvatarText: { color: Colors.brand, fontSize: 10, fontWeight: '800' }, orderName: { color: Colors.ink, fontSize: 13, fontWeight: '700' }, orderId: { color: Colors.muted, fontSize: 11, marginTop: 3 }, orderValue: { color: '#526075', fontSize: 12 }, statusWrap: { flexDirection: 'row', alignItems: 'center', gap: 5 }, statusDot: { width: 7, height: 7, borderRadius: 4 }, statusText: { color: '#526075', fontSize: 12 }, orderRowMobile: { minHeight: 66 }, footerNote: { color: '#8793A5', textAlign: 'center', fontSize: 11, marginTop: 1 },
});
