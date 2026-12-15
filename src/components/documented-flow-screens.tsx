import { useRouter, type Href } from 'expo-router';
import { Children, type ComponentProps } from 'react';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView as NativeScrollView, StyleSheet, View as NativeView } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { AppTextInput as TextInput } from '@/components/ui/app-text-input';
import { Colors } from '@/constants/theme';
import { orderTotals, usePosFlow, type OrderType, type PaymentMode, type PosOrder, type TableStatus } from '@/components/pos-flow-state';
import { useRestaurantSetup, type RestaurantFloor } from '@/components/restaurant-setup-state';
import { useAuth } from '@/components/auth-state';
import { useBreakpoint } from '@/hooks/use-breakpoint';

type Screen = 'tables' | 'table-management' | 'table-status' | 'new-order' | 'order-creation' | 'kot-processing' | 'kot-generation' | 'kot-view' | 'orders' | 'billing' | 'order-settlement' | 'payment-complete' | 'online-orders' | 'kds';
type MenuItem = { name: string; category: string; price: number; vegetarian?: boolean };

const modes: PaymentMode[] = ['Cash', 'Card', 'Due', 'Other', 'Part'];
const money = (value: number) => `₹ ${value.toLocaleString('en-IN')}`;
const tableTitle = (table: number) => table > 22 ? `Table ${table}` : table > 20 ? `Hall ${table - 20}` : `Table ${table}`;
const floorRange = (floor: RestaurantFloor) => {
  const tableNumbers = floor.tables.map((table) => table.number);
  if (!tableNumbers.length) return 'No tables yet';
  return `Tables ${Math.min(...tableNumbers)}–${Math.max(...tableNumbers)}`;
};

function View({ children, ...props }: ComponentProps<typeof NativeView>) {
  const safeChildren = Children.map(children, (child) => {
    if (typeof child !== 'string') return child;
    return child.trim() ? <Text>{child}</Text> : null;
  });
  return <NativeView {...props}>{safeChildren}</NativeView>;
}

function ScrollView({ children, ...props }: ComponentProps<typeof NativeScrollView>) {
  const safeChildren = Children.map(children, (child) => {
    if (typeof child !== 'string') return child;
    return child.trim() ? <Text>{child}</Text> : null;
  });
  return <NativeScrollView {...props}>{safeChildren}</NativeScrollView>;
}

export function DocumentedFlowScreen({ screen }: { screen: Screen }) {
  if (screen === 'tables' || screen === 'table-management') return <TableManagementScreen />;
  if (screen === 'table-status') return <TableManagementScreen statusOnly />;
  if (screen === 'new-order' || screen === 'order-creation') return <OrderCreationScreen />;
  if (screen === 'kot-processing' || screen === 'kot-generation') return <KotGenerationScreen />;
  if (screen === 'kot-view') return <KotViewScreen />;
  if (screen === 'orders') return <OrderViewScreen />;
  if (screen === 'billing' || screen === 'order-settlement') return <SettlementScreen />;
  if (screen === 'payment-complete') return <TableManagementScreen completed />;
  if (screen === 'online-orders') return <OnlineOrdersScreen />;
  return <KitchenDisplayScreen />;
}

function ScreenFrame({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: React.ReactNode }) {
  const { isMobile } = useBreakpoint();
  return <ScrollView style={s.screenScroll} contentContainerStyle={[s.screenPage, isMobile && s.screenPageMobile]} showsVerticalScrollIndicator={false}>
    <View style={s.pageHeading}><View style={s.headingText}><Text style={s.eyebrow}>{eyebrow}</Text><Text style={[s.pageTitle, isMobile && s.pageTitleMobile]}>{title}</Text><Text style={s.pageDescription}>{description}</Text></View><View style={s.restaurantTag}><Text style={s.restaurantTagName}>THE GOLDEN FORK</Text><Text style={s.restaurantTagBranch}>Indiranagar, Bengaluru</Text></View></View>
    {children}
  </ScrollView>;
}

function Button({ label, onPress, secondary = false, disabled = false, small = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean; small?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, secondary && s.buttonSecondary, disabled && s.buttonDisabled, small && s.buttonSmall, pressed && !disabled && s.pressed]}><Text style={[s.buttonText, secondary && s.buttonTextSecondary, disabled && s.buttonTextDisabled]}>{label}</Text></Pressable>;
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={s.sectionHeading}><Text style={s.sectionTitle}>{title}</Text>{subtitle && <Text style={s.sectionSubtitle}>{subtitle}</Text>}</View>;
}

function Notice({ text, success = false }: { text: string; success?: boolean }) {
  if (!text) return null;
  return <View style={[s.notice, success ? s.noticeSuccess : s.noticeInfo]}><Text style={[s.noticeText, success && s.noticeTextSuccess]}>{text}</Text></View>;
}

function TableManagementScreen({ statusOnly = false, completed = false }: { statusOnly?: boolean; completed?: boolean }) {
  const { isMobile } = useBreakpoint();
  const router = useRouter();
  const clock = useClock();
  const { user } = useAuth();
  const { floors } = useRestaurantSetup();
  const { orders, tableStatuses, startOrder, newOrder, selectOrder, selectedTable, lastCompletedOrder, notice, clearNotice } = usePosFlow();
  const [billSearch, setBillSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState(floors[0]?.id ?? '');
  const activeFloor = floors.find((floor) => floor.id === selectedArea) ?? floors[0];
  const visibleFloors = activeFloor ? [activeFloor] : [];
  const activeOrder = (tableNo: number) => orders.find((order) => order.tableNo === tableNo && !['paid', 'cancelled'].includes(order.status));
  const getTableStatus = (tableNo: number): TableStatus => {
    const order = activeOrder(tableNo);
    if (order?.billPrinted) return 'printed';
    if (order?.status === 'partial') return tableStatuses[tableNo] ?? 'running';
    if (order?.status === 'running' || order?.status === 'ready') return order.status === 'running' && order.kotNo ? 'kot' : 'running';
    return tableStatuses[tableNo] ?? 'blank';
  };
  const counts = floors.flatMap((floor) => floor.tables.map((table) => getTableStatus(table.number))).reduce((value, status) => ({ ...value, [status]: value[status] + 1 }), { blank: 0, running: 0, kot: 0, printed: 0, paid: 0 });
  const openTable = (tableNo: number) => {
    const order = activeOrder(tableNo);
    if (user?.role === 'waiter') {
      if (order) selectOrder(order.id);
      else startOrder(tableNo, 'Dine In');
      router.push('/order-creation' as Href);
      return;
    }
    if (order) {
      selectOrder(order.id);
      router.push(order.status === 'draft' ? '/order-creation' : statusOnly ? '/order-settlement' : '/table-status');
    } else {
      startOrder(tableNo, 'Dine In');
      router.push('/order-creation');
    }
  };
  return <ScreenFrame eyebrow={statusOnly ? 'TABLE STATUS MANAGEMENT' : completed ? 'PAYMENT COMPLETE' : 'TABLE VIEW & MANAGEMENT'} title={statusOnly ? 'Table status' : 'Table view'} description={statusOnly ? 'Open a running order, review its bill or choose a blank table to start service.' : 'View each floor, check availability and manage reservations and active orders.'}>
    {completed && lastCompletedOrder && <View style={s.paymentBanner}><View style={s.paymentBannerIcon}><Text style={s.paymentBannerCheck}>✓</Text></View><View style={s.paymentBannerCopy}><Text style={s.paymentBannerTitle}>Payment complete · {tableTitle(lastCompletedOrder.tableNo ?? 0)} released</Text><Text style={s.paymentBannerText}>{lastCompletedOrder.id} settled for {money(orderTotals(lastCompletedOrder).total)}. The table is now blank and available.</Text></View><Button label="Dismiss" small secondary onPress={clearNotice} /></View>}
    {!completed && notice.length > 0 && <Notice text={notice} success={notice.toLowerCase().includes('complete')} />}
    <View style={s.areaSelector}><Text style={s.areaLabel}>AREA</Text><View style={s.floorTabs}>{floors.map((floor) => <Pressable key={floor.id} onPress={() => setSelectedArea(floor.id)} style={[s.floorTab, activeFloor?.id === floor.id && s.floorTabActive]}><Text style={[s.floorTabTitle, activeFloor?.id === floor.id && s.floorTabTitleActive]}>{floor.name}</Text><Text style={s.floorTabRange}>{floorRange(floor)}</Text></Pressable>)}</View></View>
    {user?.role !== 'waiter' && <View style={[s.tableToolbar, isMobile && s.tableToolbarMobile]}><View style={s.actionRow}><Button label="＋ New Order" onPress={() => { newOrder(selectedTable, 'Dine In'); router.push('/order-creation' as Href); }} /><View style={s.billNo}><TextInput value={billSearch} onChangeText={setBillSearch} onSubmitEditing={() => { const order = orders.find((item) => item.id.toLowerCase().includes(billSearch.toLowerCase())); if (order) { selectOrder(order.id); router.push('/order-settlement' as Href); } }} placeholder="Bill No." placeholderTextColor={Colors.muted} style={s.billNoInput} /><Button label="⌕" small secondary onPress={() => { const order = orders.find((item) => item.id.toLowerCase().includes(billSearch.toLowerCase())); if (order) { selectOrder(order.id); router.push('/order-settlement' as Href); } }} /></View></View><View style={s.actionRow}><Button label="Delivery" onPress={() => { newOrder(null, 'Delivery'); router.push('/order-creation' as Href); }} /><Button label="Pick Up" onPress={() => { newOrder(null, 'Pick Up'); router.push('/order-creation' as Href); }} /><Button label="＋ Add Table" secondary onPress={() => router.push('/menu-setup' as Href)} /></View></View>}
    {user?.role !== 'waiter' && <View style={s.tableOptions}><View style={s.actionRow}><Button label="＋ Table Reservation" secondary onPress={() => router.push('/management' as Href)} /><Button label="＋ Contactless" secondary onPress={() => router.push('/configuration' as Href)} /></View><View style={s.actionRow}><Button label="Move KOT / Items" secondary onPress={() => router.push('/kot-view' as Href)} /></View></View>}
    <View style={s.legendWrap}>{([['blank', 'Blank Table'], ['running', 'Running Table'], ['printed', 'Printed Table'], ['paid', 'Paid Table'], ['kot', 'Running KOT Table']] as [TableStatus, string][]).map(([key, title]) => <View key={key} style={s.legend}><View style={[s.legendCircle, s[`table_${key}`]]} /><Text style={s.legendText}>{title}</Text></View>)}</View>
    <View style={[s.tableCountRow, isMobile && s.tableCountRowMobile]}>{([['Blank', counts.blank], ['Running', counts.running], ['Printed', counts.printed], ['Paid', counts.paid], ['KOT', counts.kot]] as const).map(([label, count]) => <View key={label} style={s.tableCount}><Text style={s.tableCountValue}>{String(count).padStart(2, '0')}</Text><Text style={s.tableCountLabel}>{label.toUpperCase()}</Text></View>)}</View>
    {visibleFloors.map((floor) => <View key={floor.id} style={s.floorSection}><View style={s.floorHeading}><Text style={s.floorSectionName}>{floor.name}</Text><Text style={s.floorSectionRange}>{floorRange(floor)}</Text></View><View style={s.tableGrid}>{floor.tables.map((table) => {
      const tableNo = table.number;
      const status = getTableStatus(tableNo);
      const order = activeOrder(tableNo);
      const elapsed = order ? Math.max(1, Math.floor((clock - order.createdAt) / 60_000)) : null;
      const amount = order ? orderTotals(order).due : null;
      return <Pressable key={tableNo} onPress={() => openTable(tableNo)} style={({ pressed }) => [s.tableCard, s[`table_${status}`], statusOnly && s.tableCardStatus, pressed && s.pressed]}>
        <Text style={s.tableCardTimer}>{elapsed !== null && status !== 'blank' ? `${elapsed} Min` : ''}</Text><Text style={s.tableCardNumber}>{tableTitle(tableNo)}</Text><Text style={s.tableCardAmount}>{amount !== null && status !== 'blank' ? money(amount) : statusLabel(status)}</Text><Text style={s.tableCardSub}>{order ? `${order.persons} Persons · ${order.orderType}` : `${table.capacity} Seats`}</Text>
      </Pressable>;
    })}</View></View>)}
    <View style={s.tableFooterActions}><Text style={s.tableFooterCaption}>Select a blank table to create an order. Select an active table to view its order.</Text></View>
  </ScreenFrame>;
}

function statusLabel(status: TableStatus) {
  return { blank: 'Blank Table', running: 'Running Table', printed: 'Printed Table', paid: 'Paid Table', kot: 'Running KOT' }[status];
}

function OrderCreationScreen() {
  const { isMobile } = useBreakpoint();
  const router = useRouter();
  const { currentOrder, selectedTable, orders, tableStatuses, addItem, changeQuantity, removeItem, updateOrder, sendKot, printBill, cancelKot, newOrder, notice } = usePosFlow();
  const { products, floors } = useRestaurantSetup();
  const { user } = useAuth();
  const [category, setCategory] = useState('Popular');
  const [search, setSearch] = useState('');
  const [showStaff, setShowStaff] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [orderNotice, setOrderNotice] = useState('');
  const categories = Array.from(new Set(['Popular', ...products.map((product) => product.category)]));
  const menu: MenuItem[] = products.flatMap((product) => product.portions.map((portion) => ({
    name: product.portions.length === 1 && portion.name.toLowerCase() === 'regular' ? product.name : `${product.name} · ${portion.name}`,
    category: product.category,
    price: portion.price,
    vegetarian: product.vegetarian,
  })));
  const order = currentOrder;
  const totals = order ? orderTotals(order) : null;
  const items = menu.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()) && (category === 'Popular' ? item.category === 'Popular' : item.category === category));
  const goKot = () => {
    sendKot();
    if (order?.items.length && user?.role !== 'waiter') router.push('/kot-view' as Href);
  };
  if (!order || !totals) return null;
  return <ScreenFrame eyebrow="ORDER CREATION & ITEM SELECTION" title="New order" description="Select a service type, add menu items and review the bill before creating the KOT.">
    <View style={[s.orderToolbar, isMobile && s.orderToolbarMobile]}><View style={s.actionRow}><Text style={s.orderNumber}>Order No. {order.id}</Text><Button label="New Order" onPress={() => { newOrder(selectedTable, 'Dine In'); setOrderNotice('New order started.'); }} /><Button label="Online Order" secondary onPress={() => { updateOrder({ orderType: 'Delivery', tableNo: null }); }} /><Button label="Cancel" secondary onPress={() => { cancelKot(order.id); router.push('/table-management' as Href); }} /></View><Text style={s.orderNotice}>Notifications　●</Text></View>
    {(notice || orderNotice) && <Notice text={orderNotice || notice} />}
    <View style={[s.orderCreationLayout, isMobile && s.orderCreationLayoutMobile]}>
      <View style={s.menuBrowser}><View style={s.menuSearchRow}><TextInput value={search} onChangeText={setSearch} placeholder="Search item" placeholderTextColor={Colors.muted} style={s.searchInput} /><TextInput placeholder="Short Code" placeholderTextColor={Colors.muted} style={s.shortCodeInput} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.categoryScroller} contentContainerStyle={s.categoryList}>{categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[s.categoryButton, category === item && s.categoryButtonActive]}><Text style={[s.categoryButtonText, category === item && s.categoryButtonTextActive]}>{item}</Text></Pressable>)}</ScrollView>
        <View style={s.foodGrid}>{items.length ? items.map((item, index) => <Pressable key={`${item.category}-${item.name}-${index}`} onPress={() => addItem(item)} style={({ pressed }) => [s.foodItem, pressed && s.pressed]}><View style={[s.foodAccent, !item.vegetarian && s.foodAccentNonVeg]} /><Text style={s.foodItemName}>{item.name}</Text><Text style={s.foodItemPrice}>{money(item.price)}</Text></Pressable>) : <Text style={s.emptyCategory}>No items configured for {category}.</Text>}</View>
      </View>
      <View style={s.orderPanel}>
        <View style={s.serviceTabs}>{(['Dine In', 'Delivery', 'Pick Up'] as OrderType[]).map((type) => <Pressable key={type} onPress={() => updateOrder({ orderType: type, tableNo: type === 'Dine In' ? order.tableNo ?? selectedTable : null })} style={[s.serviceTab, order.orderType === type && s.serviceTabActive]}><Text style={[s.serviceTabText, order.orderType === type && s.serviceTabTextActive]}>{type}</Text></Pressable>)}</View>
        <View style={s.orderMetaGrid}>{order.orderType === 'Dine In' ? <Pressable onPress={() => setShowTablePicker((v) => !v)} style={s.metaField}><Text style={s.fieldLabel}>TABLE NO.</Text><Text style={s.metaValue}>{order.tableNo ? tableTitle(order.tableNo) : 'Select table'}　⌄</Text></Pressable> : <MetaField label="ORDER TYPE" value={order.orderType} />}<MetaField label="PERSONS" value={String(order.persons)} /><Pressable onPress={() => setShowStaff((v) => !v)} style={s.metaField}><Text style={s.fieldLabel}>WAITER / STAFF</Text><Text style={s.metaValue}>{order.waiter}　⌄</Text></Pressable></View>
        {showTablePicker && <View style={s.tablePicker}>{floors.flatMap((floor) => floor.tables.map((table) => table.number)).filter((tableNo) => tableNo === order.tableNo || (!orders.some((other) => other.id !== order.id && other.tableNo === tableNo && !['paid', 'cancelled'].includes(other.status)) && (!tableStatuses[tableNo] || ['blank', 'paid'].includes(tableStatuses[tableNo])))).map((tableNo) => <Pressable key={tableNo} onPress={() => { updateOrder({ tableNo }); setShowTablePicker(false); }} style={s.tablePickerItem}><Text style={s.tablePickerItemText}>{tableTitle(tableNo)}</Text></Pressable>)}</View>}
        {showStaff && <View style={s.staffChoices}>{['Mihir', 'Ananya', 'Rohan'].map((name) => <Pressable key={name} onPress={() => { updateOrder({ waiter: name }); setShowStaff(false); }} style={s.staffChoice}><Text style={s.staffChoiceText}>{name}</Text></Pressable>)}</View>}
        {order.orderType === 'Dine In' && <View style={s.personControl}><Text style={s.fieldLabel}>Number of Persons</Text><View style={s.personStepper}><Button label="−" small secondary onPress={() => updateOrder({ persons: Math.max(1, order.persons - 1) })} /><Text style={s.personValue}>{order.persons}</Text><Button label="＋" small secondary onPress={() => updateOrder({ persons: order.persons + 1 })} /></View></View>}
        <View style={s.customerFields}><Text style={s.fieldLabel}>CUSTOMER DETAILS</Text><View style={s.customerInputs}><TextInput value={order.customerName} onChangeText={(customerName) => updateOrder({ customerName })} placeholder="Customer name" placeholderTextColor={Colors.muted} style={s.detailInput} /><TextInput value={order.customerPhone} onChangeText={(customerPhone) => updateOrder({ customerPhone })} placeholder="Mobile number" placeholderTextColor={Colors.muted} keyboardType="phone-pad" style={s.detailInput} /></View></View>
        <View style={s.cartHeader}><Text style={s.cartHeaderItem}>ITEMS</Text><Text style={s.cartHeaderCheck}>CHECK ITEMS</Text><Text style={s.cartHeaderQty}>QTY.</Text><Text style={s.cartHeaderPrice}>PRICE</Text></View>
        <ScrollView style={s.cartList} nestedScrollEnabled>{order.items.map((item) => <View key={item.id} style={s.cartItem}><Pressable accessibilityLabel={`Remove ${item.name}`} onPress={() => removeItem(item.id)} style={s.removeItem}><Text style={s.removeItemText}>×</Text></Pressable><View style={s.cartItemNameWrap}><Text style={s.cartItemName}>{item.name}</Text><Text style={s.cartItemCategory}>{item.category}</Text></View><View style={s.cartQty}><Button label="−" small secondary onPress={() => changeQuantity(item.id, -1)} /><TextInput editable={false} value={String(item.quantity)} style={s.cartQtyInput} /><Button label="＋" small secondary onPress={() => changeQuantity(item.id, 1)} /></View><Text style={s.cartPrice}>{money(item.price * item.quantity)}</Text></View>)}{order.items.length === 0 && <Text style={s.emptyCart}>Choose an item from the menu to add it to this order.</Text>}</ScrollView>
        <View style={s.billSummary}><Text style={s.billRow}><Text style={s.billLabel}>Sub Total</Text><Text style={s.billValue}>{money(totals.subtotal)}</Text></Text><View style={s.discountControls}><Text style={s.billLabel}>Discount</Text><View style={s.discountTypeOptions}>{(['percentage', 'fixed'] as const).map((type) => <Pressable key={type} onPress={() => updateOrder({ discountType: type })} style={s.radioOption}><View style={[s.radioCircle, order.discountType === type && s.radioCircleActive]} /><Text style={s.radioText}>{type === 'percentage' ? 'Percentage' : 'Fixed'}</Text></Pressable>)}<TextInput keyboardType="decimal-pad" value={String(order.discountValue || '')} onChangeText={(value) => updateOrder({ discountValue: Number(value) || 0 })} placeholder="0.00" placeholderTextColor={Colors.muted} style={s.discountInput} /></View></View><BillRow label={`Tax (${order.taxRate}%)`} value={money(totals.tax)} /><View style={s.totalBar}><Text style={s.totalLabel}>Total</Text><Text style={s.totalValue}>{money(totals.total)}</Text></View></View>
        <View style={s.orderButtons}><Button label="SAVE" secondary onPress={() => { updateOrder({ status: 'draft' }); setOrderNotice('Order saved.'); }} /><Button label="Save & Print" secondary disabled={!order.kotNo} onPress={() => { printBill(); setOrderNotice(''); }} /><Button label="Save & KOT" onPress={goKot} /><Button label="KOT & PRINT" secondary onPress={goKot} />{order.billPrinted && <Button label="Settle & Save" onPress={() => router.push('/order-settlement' as Href)} />}</View>
      </View>
    </View>
  </ScreenFrame>;
}

function MetaField({ label, value }: { label: string; value: string }) {
  return <View style={s.metaField}><Text style={s.fieldLabel}>{label}</Text><Text style={s.metaValue}>{value}</Text></View>;
}

function BillRow({ label, value }: { label: string; value: string }) {
  return <View style={s.billRow}><Text style={s.billLabel}>{label}</Text><Text style={s.billValue}>{value}</Text></View>;
}

function KotGenerationScreen() {
  const { isMobile } = useBreakpoint();
  const router = useRouter();
  const { currentOrder, sendKot, notice } = usePosFlow();
  const order = currentOrder;
  const total = order ? orderTotals(order).total : 0;
  const submit = () => {
    sendKot();
    if (order && order.items.length > 0) router.push('/kot-view' as Href);
  };
  return <ScreenFrame eyebrow="KOT GENERATION" title="Confirm kitchen order" description="Verify the selected items and order details, then send the KOT to the kitchen.">
    {notice && <Notice text={notice} />}
    <View style={[s.kotGenerationLayout, isMobile && s.kotGenerationLayoutMobile]}><View style={s.kotPreview}><View style={s.kotPreviewTop}><View><Text style={s.kotPreviewOverline}>KITCHEN ORDER TICKET</Text><Text style={s.kotPreviewNumber}>{order?.kotNo ?? 'New KOT'}</Text></View><View style={s.kotTypeTag}><Text style={s.kotTypeTagText}>{order?.orderType.toUpperCase()}</Text></View></View><View style={s.kotOrderMeta}><Text style={s.kotMetaText}>Order: {order?.id}</Text><Text style={s.kotMetaText}>{order?.tableNo ? tableTitle(order.tableNo) : order?.orderType}</Text><Text style={s.kotMetaText}>{order?.persons} Persons</Text><Text style={s.kotMetaText}>Staff: {order?.waiter}</Text></View><View style={s.kotPreviewHead}><Text>ITEM NAME</Text><Text>QTY.</Text></View>{order?.items.map((item) => <View key={item.id} style={s.kotPreviewRow}><Text style={s.kotPreviewItem}>{item.name}</Text><Text style={s.kotPreviewQty}>{item.quantity}</Text></View>)}{!order?.items.length && <Text style={s.emptyCart}>No items yet. Return to order creation and select food items.</Text>}<View style={s.kotPreviewTotal}><Text>Order total</Text><Text>{money(total)}</Text></View></View>
      <View style={s.kotSide}><SectionTitle title="KOT process" subtitle="The order becomes active after the ticket is created." /><StepLine number="1" title="Verify order" detail="Check items, quantities and table information." /><StepLine number="2" title="Send KOT" detail="The ticket appears in KOT View and KDS." /><StepLine number="3" title="Track preparation" detail="The kitchen marks items as Food Ready." /><Button label="KOT · Send to kitchen" onPress={submit} /><Button label="KOT & PRINT" secondary onPress={submit} /><Text style={s.subtleNote}>Receipt printing requires a configured printer.</Text></View>
    </View>
  </ScreenFrame>;
}

function KotViewScreen() {
  const router = useRouter();
  const { orders, markReady, cancelKot, selectOrder } = usePosFlow();
  const [search, setSearch] = useState('');
  const clock = useClock();
  const tickets = orders.filter((order) => order.kotNo && ['running', 'ready'].includes(order.status) && `${order.kotNo} ${order.id} ${order.tableNo ?? ''} ${order.orderType} ${order.items.map((item) => item.name).join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  return <ScreenFrame eyebrow="KOT VIEW" title="Kitchen order monitoring" description="Monitor kitchen tickets, elapsed time, order type, food items and readiness.">
    <View style={s.kotNav}><Pressable style={s.kotNavItem} onPress={() => router.push('/orders-billing' as Href)}><Text style={s.kotNavText}>▤　Order View</Text></Pressable><View style={[s.kotNavItem, s.kotNavItemActive]}><Text style={[s.kotNavText, s.kotNavTextActive]}>♨　KOT View</Text></View><Button label="＋ New Order" onPress={() => router.push('/order-creation' as Href)} /><Button label="Back" secondary onPress={() => router.push('/table-management' as Href)} /></View>
    <View style={s.kotTools}><TextInput value={search} onChangeText={setSearch} placeholder="⌕  Search order, table or item" placeholderTextColor={Colors.muted} style={s.searchInput} /><View style={s.orderTypeLegend}>{([['Delivery', Colors.green], ['Limit Exceed', Colors.red], ['Website', Colors.brand], ['Other', '#66758A'], ['Dine In', Colors.accent], ['Pick Up', '#22AFC0']] as const).map(([label, color]) => <View key={label} style={s.orderTypeLegendItem}><View style={[s.legendCircle, { backgroundColor: color }]} /><Text style={s.legendText}>{label}</Text></View>)}</View></View>
    <View style={s.kotCardGrid}>{tickets.map((order) => <KotTicket key={order.id} order={order} now={clock} onReady={() => markReady(order.id)} onCancel={() => cancelKot(order.id)} onOpen={() => { selectOrder(order.id); router.push('/order-settlement' as Href); }} />)}</View>
    {tickets.length === 0 && <View style={s.emptyState}><Text style={s.emptyStateTitle}>No active KOTs</Text><Text style={s.emptyStateText}>Create an order and send it to the kitchen to see it here.</Text><Button label="Create order" onPress={() => router.push('/order-creation' as Href)} /></View>}
  </ScreenFrame>;
}

function KotTicket({ order, now, onReady, onCancel, onOpen }: { order: PosOrder; now: number; onReady: () => void; onCancel: () => void; onOpen: () => void }) {
  const elapsed = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  const typeColor = orderTypeColor(order.orderType);
  return <View style={s.kotTicket}><Pressable onPress={onOpen} style={[s.kotTicketTop, { backgroundColor: typeColor }]}><View><Text style={s.kotTicketTable}>{order.tableNo ? order.tableNo : order.orderType}</Text><Text style={s.kotTicketType}>{order.orderType.toUpperCase()}</Text></View><View style={s.kotTicketTopRight}><Text style={s.kotTicketNumber}>{order.kotNo}</Text><Text style={s.kotTicketTimer}>{mm}:{ss}　MM:SS</Text></View></Pressable><View style={s.kotTicketInfo}><Text style={s.kotTicketWaiter}>♙ {order.waiter} ({order.waiter})</Text><Text style={s.kotTicketOrder}>{order.id}</Text></View><View style={s.kotTicketItemsHead}><Text>Item</Text><Text>Qty.</Text></View>{order.items.map((item) => <View key={item.id} style={s.kotTicketItem}><Text style={s.kotTicketItemName}>{item.name}</Text><Text style={s.kotTicketItemQty}>{item.quantity}</Text></View>)}<View style={s.kotTicketActions}><Pressable accessibilityLabel={`Cancel ${order.kotNo}`} onPress={onCancel} style={s.cancelKot}><Text style={s.cancelKotText}>×</Text></Pressable><Button label={order.status === 'ready' ? 'Food Is Ready ✓' : 'Food Is Ready'} onPress={onReady} /></View></View>;
}

function OrderViewScreen() {
  const router = useRouter();
  const { orders, selectOrder } = usePosFlow();
  const [search, setSearch] = useState('');
  const list = orders.filter((order) => order.status !== 'cancelled' && `${order.id} ${order.tableNo ?? ''} ${order.orderType} ${order.customerName}`.toLowerCase().includes(search.toLowerCase()));
  return <ScreenFrame eyebrow="ORDER VIEW" title="Orders & bills" description="Find active orders, follow KOT progress and open a bill for settlement.">
    <View style={s.kotNav}><View style={[s.kotNavItem, s.kotNavItemActive]}><Text style={[s.kotNavText, s.kotNavTextActive]}>▤　Order View</Text></View><Pressable style={s.kotNavItem} onPress={() => router.push('/kot-view' as Href)}><Text style={s.kotNavText}>♨　KOT View</Text></Pressable><Button label="＋ New Order" onPress={() => router.push('/order-creation' as Href)} /></View>
    <View style={s.orderListTools}><TextInput value={search} onChangeText={setSearch} placeholder="Search bill number, table or order type" placeholderTextColor={Colors.muted} style={s.searchInput} /><Text style={s.orderListCount}>{list.length} orders</Text></View>
    <View style={s.orderList}>{list.map((order) => <View key={order.id} style={s.orderListRow}><View style={s.orderListMain}><View style={[s.legendCircle, { backgroundColor: orderTypeColor(order.orderType) }]} /><View style={s.orderListCopy}><Text style={s.orderListId}>{order.id}　·　{order.kotNo ?? 'No KOT'}</Text><Text style={s.orderListMeta}>{order.tableNo ? tableTitle(order.tableNo) : order.orderType} · {order.persons} Persons · {order.waiter}</Text></View></View><Text style={s.orderListAmount}>{money(orderTotals(order).due)}</Text><View style={[s.orderStatusTag, s[`status_${order.status}`]]}><Text style={s.orderStatusText}>{order.status.toUpperCase()}</Text></View><Button label={order.status === 'paid' ? 'View bill' : 'Open bill'} secondary small onPress={() => { selectOrder(order.id); router.push('/order-settlement' as Href); }} /></View>)}</View>
    {!list.length && <View style={s.emptyState}><Text style={s.emptyStateTitle}>No matching orders</Text><Text style={s.emptyStateText}>Try another bill number or create a new order.</Text></View>}
  </ScreenFrame>;
}

function OnlineOrdersScreen() {
  const [orders, setOrders] = useState([
    { id: 'SW-2481', source: 'Swiggy', customer: 'Aarav Mehta', items: 'Paneer Tikka × 1 · Masala Dosa × 2', total: 510, status: 'New' },
    { id: 'ZO-2480', source: 'Zomato', customer: 'Diya Rao', items: 'Pulav × 1 · Garden Salad × 1', total: 290, status: 'Preparing' },
    { id: 'WEB-2479', source: 'Website', customer: 'Kabir Nair', items: 'Prawn Curry × 1', total: 320, status: 'Ready' },
  ]);
  const advance = (id: string) => setOrders((current) => current.map((order) => order.id !== id ? order : { ...order, status: order.status === 'New' ? 'Preparing' : order.status === 'Preparing' ? 'Ready' : 'Completed' }));
  const active = orders.filter((order) => order.status !== 'Completed');
  return <ScreenFrame eyebrow="ONLINE ORDERS" title="Delivery partner orders" description="Manage incoming Swiggy, Zomato and website orders from one queue.">
    <View style={s.onlinePartnerBar}><View style={s.onlinePartner}><Text style={s.onlinePartnerMarkSwiggy}>S</Text><View><Text style={s.onlinePartnerName}>Swiggy</Text><Text style={s.onlinePartnerStatus}>Connected · Accepting orders</Text></View></View><View style={s.onlinePartner}><Text style={s.onlinePartnerMarkZomato}>Z</Text><View><Text style={s.onlinePartnerName}>Zomato</Text><Text style={s.onlinePartnerStatus}>Connected · Accepting orders</Text></View></View><View style={s.onlinePartner}><Text style={s.onlinePartnerMarkWeb}>⌂</Text><View><Text style={s.onlinePartnerName}>Direct orders</Text><Text style={s.onlinePartnerStatus}>Website · Accepting orders</Text></View></View></View>
    <View style={s.onlineOrderHeading}><View><Text style={s.sectionTitle}>Incoming orders</Text><Text style={s.sectionSubtitle}>Accept new orders, track preparation and mark them ready for pickup.</Text></View><Text style={s.orderListCount}>{active.length} active</Text></View>
    <View style={s.onlineOrderGrid}>{active.map((order) => <View key={order.id} style={s.onlineOrderCard}><View style={s.onlineOrderCardTop}><View><Text style={s.onlineOrderSource}>{order.source}</Text><Text style={s.onlineOrderId}>{order.id}</Text></View><Text style={[s.onlineOrderStatus, order.status === 'New' ? s.onlineStatusNew : order.status === 'Ready' ? s.onlineStatusReady : s.onlineStatusPreparing]}>{order.status.toUpperCase()}</Text></View><Text style={s.onlineOrderCustomer}>{order.customer} · Pickup order</Text><Text style={s.onlineOrderItems}>{order.items}</Text><View style={s.onlineOrderFooter}><Text style={s.onlineOrderTotal}>{money(order.total)}</Text><Button label={order.status === 'New' ? 'Accept Order' : order.status === 'Ready' ? 'Complete Order' : 'Mark Ready'} onPress={() => advance(order.id)} /></View></View>)}</View>
    {!active.length && <View style={s.emptyState}><Text style={s.emptyStateTitle}>All orders are complete</Text><Text style={s.emptyStateText}>New Swiggy, Zomato and direct orders will appear here.</Text></View>}
  </ScreenFrame>;
}

function SettlementScreen() {
  const { isMobile } = useBreakpoint();
  const router = useRouter();
  const { floors } = useRestaurantSetup();
  const { currentOrder, selectedTable, updateOrder, changeQuantity, removeItem, settle, notice } = usePosFlow();
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [amount, setAmount] = useState('');
  const order = currentOrder;
  if (!order) return null;
  const floorName = order.tableNo === null
    ? order.orderType
    : floors.find((floor) => floor.tables.some((table) => table.number === order.tableNo))?.name ?? 'Unassigned';
  const totals = orderTotals(order);
  const due = totals.due;
  const amountValue = amount === '' ? due : Math.max(0, Number(amount) || 0);
  const canComplete = order.items.length > 0 && amountValue >= due && mode !== 'Due';
  const settleNow = () => {
    settle(mode === 'Due' ? 0 : amountValue, mode);
    if (canComplete) router.push('/payment-complete' as Href);
  };
  return <ScreenFrame eyebrow="ORDER SETTLEMENT & PAYMENT" title="Settle order" description="Review items, apply bill options, select a payment mode and enter the settlement amount.">
    {notice && <Notice text={notice} success={notice.includes('complete')} />}
    <View style={s.settlementTabs}>{(['Dine In', 'Delivery', 'Pick Up'] as OrderType[]).map((type) => <Pressable key={type} onPress={() => updateOrder({ orderType: type, tableNo: type === 'Dine In' ? order.tableNo ?? selectedTable : null })} style={[s.settlementTab, order.orderType === type && s.settlementTabActive]}><Text style={[s.settlementTabText, order.orderType === type && s.settlementTabTextActive]}>{type}</Text></Pressable>)}</View>
    <View style={[s.settlementLayout, isMobile && s.settlementLayoutMobile]}><View style={s.settlementOrderPanel}><View style={s.settlementDetails}><MetaField label="TABLE NUMBER" value={order.tableNo ? tableTitle(order.tableNo) : '—'} /><MetaField label="FLOOR / SECTION" value={floorName} /><MetaField label="ORDER REFERENCE" value={order.id} /></View><View style={s.settlementItemsHead}><Text style={s.settleItemName}>ITEM NAME</Text><Text style={s.settleQty}>QTY.</Text><Text style={s.settlePrice}>PRICE</Text></View>{order.items.map((item) => <View key={item.id} style={s.settlementItem}><Pressable onPress={() => removeItem(item.id)} style={s.removeItem}><Text style={s.removeItemText}>×</Text></Pressable><Text style={s.settleItemName}>{item.name}</Text><View style={s.settleQtyControl}><Button label="−" small secondary onPress={() => changeQuantity(item.id, -1)} /><Text>{item.quantity}</Text><Button label="＋" small secondary onPress={() => changeQuantity(item.id, 1)} /></View><Text style={s.settlePrice}>{money(item.price * item.quantity)}</Text></View>)}{order.items.length === 0 && <Text style={s.emptyCart}>This order has no items yet.</Text>}<View style={s.settlementOptions}><Button label={order.bogoOffer ? '✓ BOGO Offer' : 'BOGO Offer'} secondary={!order.bogoOffer} onPress={() => updateOrder({ bogoOffer: !order.bogoOffer })} /><Button label={order.splitBill ? '✓ Split' : 'Split Bill'} secondary={!order.splitBill} onPress={() => updateOrder({ splitBill: !order.splitBill })} /><View style={s.billTotalInline}><Text style={s.fieldLabel}>TOTAL</Text><Text style={s.billTotalAmount}>{money(totals.total)}</Text></View></View><View style={s.paymentModeRow}>{modes.map((value) => <Pressable key={value} onPress={() => setMode(value)} style={s.modeChoice}><View style={[s.radioCircle, mode === value && s.radioCircleActive]} /><Text style={s.modeChoiceText}>{value}</Text></Pressable>)}</View></View>
      <View style={s.settleSidePanel}><SectionTitle title="Settlement details" subtitle="Confirm the payment for this bill." /><BillRow label="Subtotal" value={money(totals.subtotal)} /><BillRow label="Discount / BOGO" value={money(totals.discount)} /><BillRow label={`Tax (${order.taxRate}%)`} value={money(totals.tax)} /><View style={s.settleTotal}><Text style={s.settleTotalLabel}>Total bill amount</Text><Text style={s.settleTotalValue}>{money(totals.total)}</Text></View>{order.splitBill && <BillRow label={`Per person (${order.persons})`} value={money(Math.ceil(totals.total / order.persons))} />}<Text style={s.fieldLabel}>PAYMENT MODE</Text><Text style={s.modeSelected}>{mode}</Text><Text style={s.fieldLabel}>SETTLEMENT AMOUNT</Text><TextInput value={amount === '' ? String(due) : amount} onChangeText={(value) => setAmount(value)} keyboardType="decimal-pad" style={s.settlementAmountInput} /><BillRow label="Balance due" value={money(Math.max(0, due - amountValue))} /><Button label={!order.items.length ? 'Add items first' : mode === 'Due' ? 'Save as Due' : canComplete ? 'Settle & Save' : 'Save Partial Payment'} onPress={settleNow} disabled={!order.items.length} /><Text style={s.subtleNote}>{canComplete ? 'Full settlement closes the order and releases the table.' : 'A partial or due payment keeps the order open and the table in service.'}</Text></View>
    </View>
  </ScreenFrame>;
}

function KitchenDisplayScreen() {
  const router = useRouter();
  const { orders, markReady } = usePosFlow();
  const clock = useClock();
  const tickets = orders.filter((order) => order.kotNo && ['running', 'ready'].includes(order.status));
  return <ScreenFrame eyebrow="KITCHEN DISPLAY SYSTEM" title="Kitchen display" description="Incoming customer orders, item quantities and preparation time for the kitchen team.">
    <View style={s.kdsHeader}><View style={s.kdsLive}><View style={s.liveDot} /><Text style={s.kdsLiveText}>Kitchen is accepting orders</Text></View><Button label="View all KOTs" secondary onPress={() => router.push('/kot-view' as Href)} /></View>
    <View style={s.kdsGrid}>{tickets.map((order) => <KdsCard key={order.id} order={order} now={clock} onReady={() => markReady(order.id)} />)}</View>
    {!tickets.length && <View style={s.emptyState}><Text style={s.emptyStateTitle}>No incoming orders</Text><Text style={s.emptyStateText}>Kitchen tickets appear here after KOT generation.</Text></View>}
  </ScreenFrame>;
}

function KdsCard({ order, now, onReady }: { order: PosOrder; now: number; onReady: () => void }) {
  const seconds = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  return <View style={s.kdsCard}><View style={s.kdsCardHeading}><View><Text style={s.kdsTicketNo}>{order.kotNo}</Text><Text style={s.kdsReference}>{order.id} · {order.tableNo ? tableTitle(order.tableNo) : order.orderType}</Text></View><Text style={s.kdsTimer}>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</Text></View><View style={[s.kdsTypeTag, { backgroundColor: `${orderTypeColor(order.orderType)}26` }]}><Text style={[s.kdsTypeText, { color: orderTypeColor(order.orderType) }]}>{order.orderType.toUpperCase()}</Text></View>{order.items.map((item) => <View key={item.id} style={s.kdsItem}><Text style={s.kdsQty}>{item.quantity}×</Text><Text style={s.kdsItemName}>{item.name}</Text></View>)}<Button label={order.status === 'ready' ? 'Food Ready ✓' : 'Food Ready'} onPress={onReady} /></View>;
}

function StepLine({ number, title, detail }: { number: string; title: string; detail: string }) {
  return <View style={s.stepLine}><View style={s.stepNumber}><Text style={s.stepNumberText}>{number}</Text></View><View style={s.stepCopy}><Text style={s.stepTitle}>{title}</Text><Text style={s.stepDetail}>{detail}</Text></View></View>;
}

function orderTypeColor(type: OrderType) {
  if (type === 'Dine In') return '#E6AF26';
  if (type === 'Pick Up') return '#22AFC0';
  return Colors.green;
}

function useClock() {
  const [clock, setClock] = useState(0);
  useEffect(() => {
    const update = () => setClock(Date.now());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);
  return clock;
}

const s = StyleSheet.create({
  screenScroll: { flex: 1, backgroundColor: Colors.canvas }, screenPage: { width: '100%', maxWidth: 1500, alignSelf: 'center', padding: 24, paddingBottom: 42, gap: 16 }, screenPageMobile: { padding: 14, paddingTop: 18, gap: 13 }, pageHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }, headingText: { flex: 1, minWidth: 0 }, eyebrow: { color: Colors.brand, fontSize: 12, fontWeight: '700', letterSpacing: 1.1 }, pageTitle: { color: Colors.ink, fontSize: 26, lineHeight: 32, fontWeight: '700', marginTop: 4 }, pageTitleMobile: { fontSize: 21, lineHeight: 27 }, pageDescription: { color: Colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 }, restaurantTag: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 }, restaurantTagName: { color: Colors.ink, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }, restaurantTagBranch: { color: Colors.muted, fontSize: 12, marginTop: 2 },
  button: { minHeight: 36, paddingHorizontal: 12, borderRadius: 7, backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center' }, buttonSecondary: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }, buttonDisabled: { backgroundColor: '#E8EBF1' }, buttonSmall: { minHeight: 27, minWidth: 30, paddingHorizontal: 7, borderRadius: 5 }, buttonText: { color: Colors.surface, fontSize: 12, fontWeight: '500' }, buttonTextSecondary: { color: Colors.ink }, buttonTextDisabled: { color: Colors.muted }, pressed: { opacity: 0.7 }, actionRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 }, sectionHeading: { gap: 4 }, sectionTitle: { color: Colors.ink, fontSize: 20, fontWeight: '600' }, sectionSubtitle: { color: Colors.muted, fontSize: 14, lineHeight: 20 }, fieldLabel: { color: Colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 }, metaValue: { color: Colors.ink, fontSize: 12, fontWeight: '700', marginTop: 4 }, notice: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 8, borderWidth: 1 }, noticeInfo: { backgroundColor: Colors.brandSoft, borderColor: '#C6D8FB' }, noticeSuccess: { backgroundColor: Colors.greenSoft, borderColor: '#BDE7D6' }, noticeText: { color: Colors.brandDark, fontSize: 12, fontWeight: '700' }, noticeTextSuccess: { color: Colors.green },
  tableToolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: 10 }, tableToolbarMobile: { alignItems: 'flex-start' }, billNo: { height: 36, minWidth: 100, borderWidth: 1, borderColor: Colors.border, borderRadius: 7, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }, billNoIcon: { color: Colors.muted, fontSize: 18 }, billNoText: { color: Colors.muted, fontSize: 11 }, tableOptions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }, legendWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 15, flexWrap: 'wrap', paddingVertical: 4 }, legend: { flexDirection: 'row', alignItems: 'center', gap: 6 }, legendCircle: { width: 10, height: 10, borderRadius: 6 }, legendText: { color: Colors.muted, fontSize: 10 }, areaSelector: { gap: 6 }, areaLabel: { color: Colors.muted, fontSize: 12, letterSpacing: 0.8, fontWeight: '700' }, floorTabs: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' }, floorTab: { minWidth: 120, paddingVertical: 8, paddingHorizontal: 11, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, borderRadius: 7 }, floorTabActive: { borderColor: Colors.brand, backgroundColor: Colors.brandSoft }, floorTabTitle: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, floorTabTitleActive: { color: Colors.brand }, floorTabRange: { color: Colors.muted, fontSize: 12, marginTop: 3 }, tableCountRow: { flexDirection: 'row', gap: 8 }, tableCountRowMobile: { flexWrap: 'wrap' }, tableCount: { minWidth: 65, alignItems: 'center', paddingVertical: 7, paddingHorizontal: 10, borderRadius: 7, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }, tableCountValue: { color: Colors.ink, fontSize: 16, fontWeight: '700' }, tableCountLabel: { color: Colors.muted, fontSize: 12, fontWeight: '700', marginTop: 2 }, tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, tableCard: { width: 91, minHeight: 93, borderWidth: 1, borderStyle: 'dashed', borderColor: '#AEB8C6', borderRadius: 8, alignItems: 'center', justifyContent: 'center', padding: 7, gap: 4 }, tableCardStatus: { width: 103, minHeight: 105 }, table_blank: { backgroundColor: '#FFFFFF', borderColor: '#C8CED8' }, table_running: { backgroundColor: '#DFF2FF', borderColor: '#8CC7EA' }, table_printed: { backgroundColor: '#DDF5E7', borderColor: '#92D5A5' }, table_paid: { backgroundColor: '#FFF1DD', borderColor: '#F0CD91' }, table_kot: { backgroundColor: '#FFF3B4', borderColor: '#E8CC58' }, tableCardTimer: { minHeight: 12, color: Colors.muted, fontSize: 9 }, tableCardNumber: { color: Colors.ink, fontSize: 16, fontWeight: '700' }, tableCardAmount: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, tableCardSub: { color: Colors.muted, fontSize: 12, textAlign: 'center' }, tableFooterActions: { gap: 4, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10 }, tableFooterCaption: { color: Colors.muted, fontSize: 10 },
  paymentBanner: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: Colors.greenSoft, borderWidth: 1, borderColor: '#B8E2D0', borderRadius: 9, padding: 11 }, paymentBannerIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.green, alignItems: 'center', justifyContent: 'center' }, paymentBannerCheck: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' }, paymentBannerCopy: { flex: 1 }, paymentBannerTitle: { color: Colors.green, fontSize: 12, fontWeight: '700' }, paymentBannerText: { color: '#45695B', fontSize: 12, marginTop: 3 },
  orderToolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: 9, gap: 8 }, orderToolbarMobile: { alignItems: 'flex-start', flexDirection: 'column' }, orderNumber: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, orderNotice: { color: Colors.muted, fontSize: 11 }, orderCreationLayout: { flexDirection: 'row', alignItems: 'stretch', gap: 12 }, orderCreationLayoutMobile: { flexDirection: 'column' }, menuBrowser: { flex: 1.12, minWidth: 0, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, padding: 10, gap: 9 }, menuSearchRow: { flexDirection: 'row', gap: 7 }, searchInput: { height: 36, minWidth: 145, flex: 1, paddingHorizontal: 10, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, color: Colors.ink, backgroundColor: Colors.surface, fontSize: 11 }, shortCodeInput: { height: 36, minWidth: 90, flex: 1, paddingHorizontal: 10, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, color: Colors.ink, fontSize: 11 }, categoryScroller: { maxHeight: 62 }, categoryList: { gap: 5, paddingBottom: 2 }, categoryButton: { minWidth: 73, minHeight: 43, paddingHorizontal: 9, justifyContent: 'center', borderRadius: 6, backgroundColor: '#F1F3F6' }, categoryButtonActive: { backgroundColor: Colors.brand }, categoryButtonText: { color: '#526075', fontSize: 12, fontWeight: '700', textAlign: 'center' }, categoryButtonTextActive: { color: '#FFFFFF' }, foodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, foodItem: { flexGrow: 1, flexBasis: '30%', minWidth: 112, minHeight: 64, padding: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, backgroundColor: '#FFFFFF', justifyContent: 'space-between' }, foodAccent: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 3, borderTopLeftRadius: 6, borderBottomLeftRadius: 6, backgroundColor: Colors.green }, foodAccentNonVeg: { backgroundColor: Colors.red }, foodItemName: { color: Colors.ink, fontSize: 14, fontWeight: '400', marginLeft: 5 }, foodItemPrice: { color: Colors.muted, fontSize: 14, marginLeft: 5, marginTop: 3 }, emptyCategory: { color: Colors.muted, fontSize: 12, padding: 12 },
  orderPanel: { flex: 1, minWidth: 300, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, overflow: 'hidden' }, serviceTabs: { flexDirection: 'row', backgroundColor: '#343A46' }, serviceTab: { flex: 1, minHeight: 39, alignItems: 'center', justifyContent: 'center', backgroundColor: '#343A46' }, serviceTabActive: { backgroundColor: Colors.brand }, serviceTabText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, serviceTabTextActive: { color: '#FFFFFF' }, orderMetaGrid: { flexDirection: 'row', padding: 9, borderBottomWidth: 1, borderBottomColor: Colors.border }, metaField: { flex: 1, minWidth: 0, paddingHorizontal: 5, borderRightWidth: 1, borderRightColor: Colors.border }, personControl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 5 }, personStepper: { flexDirection: 'row', alignItems: 'center', gap: 8 }, personValue: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, staffChoices: { flexDirection: 'row', gap: 5, paddingHorizontal: 10 }, staffChoice: { borderRadius: 5, paddingVertical: 5, paddingHorizontal: 8, backgroundColor: Colors.brandSoft }, staffChoiceText: { color: Colors.brand, fontSize: 12, fontWeight: '700' }, customerFields: { gap: 5, paddingHorizontal: 10, paddingVertical: 8 }, customerInputs: { flexDirection: 'row', gap: 6 }, detailInput: { flex: 1, minWidth: 0, height: 32, borderWidth: 1, borderColor: Colors.border, borderRadius: 5, paddingHorizontal: 7, color: Colors.ink, fontSize: 10 }, cartHeader: { minHeight: 27, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, backgroundColor: '#F3F4F6', borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.border }, cartHeaderItem: { flex: 1, color: Colors.muted, fontSize: 12, fontWeight: '700' }, cartHeaderCheck: { width: 62, color: Colors.muted, fontSize: 12, textAlign: 'center' }, cartHeaderQty: { width: 90, color: Colors.muted, fontSize: 12, textAlign: 'center' }, cartHeaderPrice: { width: 58, color: Colors.muted, fontSize: 12, textAlign: 'right' }, cartList: { maxHeight: 200, minHeight: 55 }, cartItem: { minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }, removeItem: { width: 17, height: 17, borderRadius: 10, backgroundColor: Colors.red, alignItems: 'center', justifyContent: 'center' }, removeItemText: { color: '#FFFFFF', fontSize: 15, lineHeight: 16, fontWeight: '700' }, cartItemNameWrap: { flex: 1, minWidth: 40 }, cartItemName: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, cartItemCategory: { color: Colors.muted, fontSize: 8 }, cartQty: { flexDirection: 'row', alignItems: 'center', gap: 3 }, cartQtyInput: { width: 28, height: 25, borderWidth: 1, borderColor: Colors.border, textAlign: 'center', color: Colors.ink, fontSize: 12, padding: 0 }, cartPrice: { width: 59, textAlign: 'right', color: Colors.ink, fontSize: 14 }, emptyCart: { color: Colors.muted, fontSize: 12, textAlign: 'center', padding: 12 }, billSummary: { paddingHorizontal: 10, paddingTop: 5 }, billRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }, billLabel: { color: Colors.muted, fontSize: 10 }, billValue: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, discountControls: { minHeight: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 }, discountTypeOptions: { flexDirection: 'row', alignItems: 'center', gap: 6 }, radioOption: { flexDirection: 'row', alignItems: 'center', gap: 3 }, radioCircle: { width: 11, height: 11, borderRadius: 6, borderWidth: 1, borderColor: Colors.muted }, radioCircleActive: { borderColor: Colors.brand, backgroundColor: Colors.brand }, radioText: { color: Colors.muted, fontSize: 8 }, discountInput: { width: 44, height: 24, borderWidth: 1, borderColor: Colors.border, borderRadius: 4, textAlign: 'center', color: Colors.ink, fontSize: 12, padding: 2 }, totalBar: { minHeight: 34, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 9, borderRadius: 5, backgroundColor: Colors.green }, totalLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, totalValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' }, orderButtons: { flexDirection: 'row', gap: 4, padding: 8, flexWrap: 'wrap' },
  kotGenerationLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 }, kotGenerationLayoutMobile: { flexDirection: 'column' }, kotPreview: { flex: 1.3, minWidth: 260, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, padding: 15 }, kotPreviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: 12 }, kotPreviewOverline: { color: Colors.brand, fontSize: 12, fontWeight: '700', letterSpacing: 0.8 }, kotPreviewNumber: { color: Colors.ink, fontSize: 22, fontWeight: '700', marginTop: 4 }, kotTypeTag: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 6, backgroundColor: Colors.accentSoft }, kotTypeTagText: { color: '#9A7109', fontSize: 12, fontWeight: '700' }, kotOrderMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingVertical: 10 }, kotMetaText: { color: Colors.muted, fontSize: 10 }, kotPreviewHead: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, backgroundColor: '#F4F5F7', paddingHorizontal: 8 }, kotPreviewHeadText: { color: Colors.muted, fontSize: 12, fontWeight: '700' }, kotPreviewRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }, kotPreviewItem: { color: Colors.ink, fontSize: 14 }, kotPreviewQty: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, kotPreviewTotal: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 11, color: Colors.ink, fontSize: 12, fontWeight: '700' }, kotSide: { flex: 1, minWidth: 240, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, padding: 15, gap: 10 }, stepLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 6 }, stepNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.brandSoft, alignItems: 'center', justifyContent: 'center' }, stepNumberText: { color: Colors.brand, fontSize: 12, fontWeight: '700' }, stepCopy: { flex: 1 }, stepTitle: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, stepDetail: { color: Colors.muted, fontSize: 12, lineHeight: 15, marginTop: 2 }, subtleNote: { color: Colors.muted, fontSize: 12, lineHeight: 14 },
  orderListTools: { flexDirection: 'row', alignItems: 'center', gap: 10 }, orderListCount: { color: Colors.muted, fontSize: 10 }, orderList: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, overflow: 'hidden' }, orderListRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: Colors.border }, orderListMain: { flex: 1, minWidth: 160, flexDirection: 'row', alignItems: 'center', gap: 8 }, orderListCopy: { flex: 1 }, orderListId: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, orderListMeta: { color: Colors.muted, fontSize: 12, marginTop: 3 }, orderListAmount: { width: 78, color: Colors.ink, fontSize: 14, fontWeight: '400' }, orderStatusTag: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 5, backgroundColor: Colors.brandSoft }, status_draft: { backgroundColor: '#F0F2F5' }, status_running: { backgroundColor: '#FFF4D7' }, status_ready: { backgroundColor: Colors.greenSoft }, status_partial: { backgroundColor: '#FFF0E2' }, status_paid: { backgroundColor: Colors.brandSoft }, status_cancelled: { backgroundColor: Colors.redSoft }, orderStatusText: { color: Colors.ink, fontSize: 12, fontWeight: '700' },
  kotNav: { flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: 5 }, kotNavItem: { minHeight: 38, paddingHorizontal: 14, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, kotNavItemActive: { borderBottomColor: Colors.brand }, kotNavText: { color: Colors.muted, fontSize: 12 }, kotNavTextActive: { color: Colors.ink, fontWeight: '700' }, kotTools: { gap: 10 }, orderTypeLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 12 }, orderTypeLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 }, kotCardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start' }, kotTicket: { flexBasis: 270, flexGrow: 1, minWidth: 245, maxWidth: 380, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, overflow: 'hidden' }, kotTicketTop: { minHeight: 49, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10 }, kotTicketTable: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' }, kotTicketType: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginTop: 2 }, kotTicketTopRight: { alignItems: 'flex-end' }, kotTicketNumber: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, kotTicketTimer: { color: '#FFFFFF', fontSize: 12, marginTop: 2 }, kotTicketInfo: { flexDirection: 'row', justifyContent: 'space-between', padding: 9, borderBottomWidth: 1, borderBottomColor: Colors.border }, kotTicketWaiter: { color: Colors.ink, fontSize: 9 }, kotTicketOrder: { color: Colors.muted, fontSize: 9 }, kotTicketItemsHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#F2F3F5' }, kotTicketItemsHeadText: { color: Colors.muted, fontSize: 12, fontWeight: '700' }, kotTicketItem: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#F0F2F5' }, kotTicketItemName: { color: Colors.ink, fontSize: 14 }, kotTicketItemQty: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, kotTicketActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8 }, cancelKot: { width: 28, height: 28, borderRadius: 15, borderWidth: 2, borderColor: '#B7C0CE', alignItems: 'center', justifyContent: 'center' }, cancelKotText: { color: Colors.muted, fontSize: 19, lineHeight: 20 }, emptyState: { alignItems: 'center', gap: 7, padding: 26, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9 }, emptyStateTitle: { color: Colors.ink, fontSize: 15, fontWeight: '700' }, emptyStateText: { color: Colors.muted, fontSize: 12, textAlign: 'center' },
  settlementTabs: { flexDirection: 'row', backgroundColor: '#343A46', borderRadius: 7, overflow: 'hidden' }, settlementTab: { flex: 1, minHeight: 37, alignItems: 'center', justifyContent: 'center', backgroundColor: '#343A46' }, settlementTabActive: { backgroundColor: Colors.brand }, settlementTabText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, settlementTabTextActive: { color: '#FFFFFF' }, settlementLayout: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 }, settlementLayoutMobile: { flexDirection: 'column' }, settlementOrderPanel: { flex: 1.2, minWidth: 0, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, backgroundColor: Colors.surface, overflow: 'hidden' }, settlementDetails: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.border }, settlementItemsHead: { flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: '#F1F2F4' }, settleItemName: { flex: 1, color: Colors.ink, fontSize: 14 }, settleQty: { width: 90, color: Colors.ink, fontSize: 14, textAlign: 'center' }, settlePrice: { width: 75, color: Colors.ink, fontSize: 14, textAlign: 'right' }, settlementItem: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderBottomWidth: 1, borderBottomColor: Colors.border }, settleQtyControl: { width: 90, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 }, settlementOptions: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap', padding: 8, backgroundColor: '#353B46' }, billTotalInline: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 }, billTotalAmount: { color: Colors.accent, fontSize: 16, fontWeight: '700' }, paymentModeRow: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', padding: 10, backgroundColor: '#747A84' }, modeChoice: { flexDirection: 'row', alignItems: 'center', gap: 5 }, modeChoiceText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, settleSidePanel: { flex: 0.8, minWidth: 245, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, padding: 14, gap: 10 }, settleTotal: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#343A46', padding: 10, borderRadius: 6 }, settleTotalLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' }, settleTotalValue: { color: Colors.accent, fontSize: 14, fontWeight: '700' }, modeSelected: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, settlementAmountInput: { height: 40, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, paddingHorizontal: 10, color: Colors.ink, fontSize: 14, textAlign: 'right' },
  kdsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, kdsLive: { flexDirection: 'row', alignItems: 'center', gap: 7 }, liveDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: Colors.green }, kdsLiveText: { color: Colors.green, fontSize: 12, fontWeight: '700' }, kdsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, kdsCard: { flexBasis: 285, flexGrow: 1, minWidth: 255, maxWidth: 440, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 9, padding: 12, gap: 9 }, kdsCardHeading: { flexDirection: 'row', justifyContent: 'space-between' }, kdsTicketNo: { color: Colors.ink, fontSize: 14, fontWeight: '700' }, kdsReference: { color: Colors.muted, fontSize: 12, marginTop: 3 }, kdsTimer: { color: Colors.brand, fontSize: 15, fontWeight: '700' }, kdsTypeTag: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 4, borderRadius: 5 }, kdsTypeText: { fontSize: 12, fontWeight: '700' }, kdsItem: { minHeight: 37, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F5F6F8', borderRadius: 5, paddingHorizontal: 8 }, kdsQty: { width: 26, color: Colors.brand, fontSize: 12, fontWeight: '700' }, kdsItemName: { color: Colors.ink, fontSize: 14, fontWeight: '400' },
  billNoInput: { width: 105, height: 33, paddingHorizontal: 8, color: Colors.ink, fontSize: 10 }, floorSection: { gap: 6, paddingTop: 3 }, floorHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, floorSectionName: { color: '#A94E56', fontSize: 12, fontWeight: '700' }, floorSectionRange: { color: Colors.muted, fontSize: 9 },
  tablePicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, borderWidth: 1, borderColor: Colors.border, borderRadius: 6, backgroundColor: Colors.surface }, tablePickerItem: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 5, backgroundColor: Colors.brandSoft }, tablePickerItemText: { color: Colors.brand, fontSize: 12, fontWeight: '700' },
  onlinePartnerBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, onlinePartner: { flex: 1, minWidth: 180, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.surface }, onlinePartnerMarkSwiggy: { color: '#EF6B2D', fontSize: 20, fontWeight: '700' }, onlinePartnerMarkZomato: { color: '#D63742', fontSize: 20, fontWeight: '700' }, onlinePartnerMarkWeb: { color: Colors.brand, fontSize: 19, fontWeight: '700' }, onlinePartnerName: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, onlinePartnerStatus: { color: Colors.green, fontSize: 12, marginTop: 3 }, onlineOrderHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, onlineOrderGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, onlineOrderCard: { flex: 1, flexBasis: 270, minWidth: 245, gap: 9, padding: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: Colors.surface }, onlineOrderCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, onlineOrderSource: { color: Colors.ink, fontSize: 12, fontWeight: '700' }, onlineOrderId: { color: Colors.muted, fontSize: 12, marginTop: 2 }, onlineOrderStatus: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 5, fontSize: 12, fontWeight: '700', overflow: 'hidden' }, onlineStatusNew: { color: '#A54D15', backgroundColor: '#FFF0E2' }, onlineStatusPreparing: { color: '#9A7109', backgroundColor: Colors.accentSoft }, onlineStatusReady: { color: Colors.green, backgroundColor: Colors.greenSoft }, onlineOrderCustomer: { color: Colors.ink, fontSize: 14, fontWeight: '400' }, onlineOrderItems: { color: Colors.muted, fontSize: 14, lineHeight: 16 }, onlineOrderFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 7, borderTopWidth: 1, borderTopColor: Colors.border }, onlineOrderTotal: { color: Colors.ink, fontSize: 12, fontWeight: '700' },
});
