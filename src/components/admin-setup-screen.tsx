import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { AppTextInput as TextInput } from '@/components/ui/app-text-input';
import { useRestaurantSetup } from '@/components/restaurant-setup-state';
import { Colors } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';

type SetupTab = 'menu' | 'floors';
type PortionDraft = { id: string; name: string; price: string };

const money = (amount: number) => `₹ ${amount.toLocaleString('en-IN')}`;
const tableName = (number: number) => number > 22 ? `Table ${number}` : number > 20 ? `Hall ${number - 20}` : `Table ${number}`;

export function AdminSetupScreen() {
  const { isMobile } = useBreakpoint();
  const { products, floors, addProduct, addFloor, addTable } = useRestaurantSetup();
  const [activeTab, setActiveTab] = useState<SetupTab>('menu');
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('');
  const [vegetarian, setVegetarian] = useState(true);
  const [portions, setPortions] = useState<PortionDraft[]>([{ id: 'portion-initial', name: 'Regular', price: '' }]);
  const [productError, setProductError] = useState('');
  const [productNotice, setProductNotice] = useState('');
  const [floorName, setFloorName] = useState('');
  const [selectedFloorId, setSelectedFloorId] = useState(floors[0]?.id ?? '');
  const [tableCapacity, setTableCapacity] = useState('4');
  const [floorError, setFloorError] = useState('');
  const [floorNotice, setFloorNotice] = useState('');

  const categories = Array.from(new Set(products.map((product) => product.category)));
  const nextTableNumber = floors.flatMap((floor) => floor.tables.map((table) => table.number)).reduce((max, number) => Math.max(max, number), 0) + 1;
  const selectedFloor = floors.find((floor) => floor.id === selectedFloorId) ?? floors[0];
  const tableCount = floors.reduce((total, floor) => total + floor.tables.length, 0);

  const updatePortion = (id: string, patch: Partial<PortionDraft>) => {
    setPortions((current) => current.map((portion) => portion.id === id ? { ...portion, ...patch } : portion));
  };

  const saveProduct = () => {
    const name = productName.trim();
    const productCategory = category.trim();
    if (!name || !productCategory) {
      setProductError('Enter a product name and category.');
      setProductNotice('');
      return;
    }
    if (products.some((product) => product.name.toLowerCase() === name.toLowerCase() && product.category.toLowerCase() === productCategory.toLowerCase())) {
      setProductError('That product already exists in this category.');
      setProductNotice('');
      return;
    }
    const cleanPortions = portions.map((portion) => ({ ...portion, name: portion.name.trim(), price: Number(portion.price) }));
    if (cleanPortions.some((portion) => !portion.name || !Number.isFinite(portion.price) || portion.price <= 0)) {
      setProductError('Add a portion name and a price greater than zero for every portion.');
      setProductNotice('');
      return;
    }

    addProduct({
      name,
      category: productCategory,
      vegetarian,
      portions: cleanPortions.map((portion) => ({ id: portion.id, name: portion.name, price: portion.price })),
    });
    setProductName('');
    setCategory('');
    setVegetarian(true);
    setPortions([{ id: `portion-${Date.now()}`, name: 'Regular', price: '' }]);
    setProductError('');
    setProductNotice(`${name} added to ${productCategory}.`);
  };

  const saveFloor = () => {
    const name = floorName.trim();
    if (!name) {
      setFloorError('Enter a floor or area name.');
      setFloorNotice('');
      return;
    }
    if (floors.some((floor) => floor.name.toLowerCase() === name.toLowerCase())) {
      setFloorError('A floor with this name already exists.');
      setFloorNotice('');
      return;
    }
    const floor = addFloor(name);
    setSelectedFloorId(floor.id);
    setFloorName('');
    setFloorError('');
    setFloorNotice(`${name} added.`);
  };

  const saveTable = () => {
    const capacity = Number(tableCapacity);
    if (!selectedFloor) {
      setFloorError('Add a floor before adding a table.');
      setFloorNotice('');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setFloorError('Enter a valid seating capacity.');
      setFloorNotice('');
      return;
    }
    const number = addTable(selectedFloor.id, capacity);
    setFloorError('');
    setFloorNotice(`${tableName(number)} added to ${selectedFloor.name}.`);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.page, isMobile && styles.pageMobile]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={[styles.pageHeader, isMobile && styles.pageHeaderMobile]}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ADMIN WORKSPACE</Text>
          <Text style={[styles.title, isMobile && styles.titleMobile]}>Menu & floor setup</Text>
          <Text style={styles.description}>Add menu products with portion prices, then organize floors and dining tables.</Text>
        </View>
        <View style={styles.headerMark}><Text style={styles.headerMarkText}>S</Text></View>
      </View>

      <View style={[styles.stats, isMobile && styles.statsMobile]}>
        <SummaryCard label="MENU PRODUCTS" value={String(products.length)} detail={`${products.reduce((sum, product) => sum + product.portions.length, 0)} portions`} />
        <SummaryCard label="FLOORS & AREAS" value={String(floors.length)} detail={`${tableCount} tables`} />
      </View>

      <View style={styles.tabs}>
        <TabButton label="Products & portions" active={activeTab === 'menu'} onPress={() => setActiveTab('menu')} />
        <TabButton label="Floors & tables" active={activeTab === 'floors'} onPress={() => setActiveTab('floors')} />
      </View>

      {activeTab === 'menu' ? (
        <View style={[styles.contentLayout, !isMobile && styles.contentLayoutWide]}>
          <View style={[styles.formCard, !isMobile && styles.productForm]}>
            <CardHeading title="Add a product" description="Create a menu item and set one or more portion prices." />
            <Text style={styles.label}>PRODUCT NAME</Text>
            <TextInput value={productName} onChangeText={setProductName} placeholder="e.g. Paneer Tikka" placeholderTextColor={Colors.muted} style={styles.input} returnKeyType="next" />
            <Text style={styles.label}>CATEGORY</Text>
            <TextInput value={category} onChangeText={setCategory} placeholder="e.g. Starters" placeholderTextColor={Colors.muted} style={styles.input} returnKeyType="done" />
            {categories.length > 0 && <View style={styles.chipRow}>{categories.map((item) => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text></Pressable>)}</View>}

            <View style={styles.portionHeading}>
              <Text style={styles.label}>PORTIONS & PRICES</Text>
              <Pressable accessibilityRole="button" onPress={() => setPortions((current) => [...current, { id: `portion-${Date.now()}-${current.length}`, name: '', price: '' }])} style={styles.addPortion}>
                <Text style={styles.addPortionText}>＋ Add portion</Text>
              </Pressable>
            </View>
            {portions.map((portion) => (
              <View key={portion.id} style={styles.portionRow}>
                <TextInput accessibilityLabel="Portion name" value={portion.name} onChangeText={(name) => updatePortion(portion.id, { name })} placeholder="Regular / Large" placeholderTextColor={Colors.muted} style={[styles.input, styles.portionName]} />
                <TextInput accessibilityLabel="Portion price" value={portion.price} onChangeText={(price) => updatePortion(portion.id, { price })} placeholder="₹ Price" placeholderTextColor={Colors.muted} keyboardType="decimal-pad" style={[styles.input, styles.portionPrice]} />
                {portions.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${portion.name || 'portion'}`} onPress={() => setPortions((current) => current.filter((item) => item.id !== portion.id))} style={styles.removePortion}><Text style={styles.removePortionText}>×</Text></Pressable>}
              </View>
            ))}

            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: vegetarian }} onPress={() => setVegetarian((value) => !value)} style={styles.vegetarianOption}>
              <View style={[styles.checkbox, vegetarian && styles.checkboxChecked]}>{vegetarian && <Text style={styles.checkmark}>✓</Text>}</View>
              <Text style={styles.vegetarianText}>Vegetarian</Text>
            </Pressable>
            {productError ? <Text style={styles.errorText}>{productError}</Text> : null}
            {productNotice ? <Text style={styles.successText}>{productNotice}</Text> : null}
            <PrimaryButton label="Add product" onPress={saveProduct} />
          </View>

          <View style={styles.listSection}>
            <CardHeading title="Menu catalog" description="These products and portions are available to add to new orders." />
            {products.map((product) => (
              <View key={product.id} style={styles.productCard}>
                <View style={[styles.foodMarker, !product.vegetarian && styles.foodMarkerNonVeg]} />
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productCategory}>{product.category}</Text>
                  <View style={styles.priceList}>{product.portions.map((portion) => <Text key={portion.id} style={styles.priceTag}>{portion.name} · {money(portion.price)}</Text>)}</View>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={[styles.contentLayout, !isMobile && styles.contentLayoutWide]}>
          <View style={[styles.formCard, !isMobile && styles.productForm]}>
            <CardHeading title="Add a floor or area" description="Use floors, patios, or private dining areas to group tables." />
            <Text style={styles.label}>FLOOR / AREA NAME</Text>
            <View style={styles.inlineForm}>
              <TextInput value={floorName} onChangeText={setFloorName} placeholder="e.g. Rooftop" placeholderTextColor={Colors.muted} style={[styles.input, styles.inlineInput]} returnKeyType="done" onSubmitEditing={saveFloor} />
              <PrimaryButton label="Add floor" onPress={saveFloor} />
            </View>

            <View style={styles.divider} />
            <CardHeading title="Add a table" description={`Next table number: ${tableName(nextTableNumber)}`} />
            {floors.length > 0 && <View style={styles.floorChoices}>{floors.map((floor) => <Pressable key={floor.id} onPress={() => setSelectedFloorId(floor.id)} style={[styles.chip, selectedFloor?.id === floor.id && styles.chipActive]}><Text style={[styles.chipText, selectedFloor?.id === floor.id && styles.chipTextActive]}>{floor.name}</Text></Pressable>)}</View>}
            <Text style={styles.label}>SEATING CAPACITY</Text>
            <View style={styles.inlineForm}>
              <TextInput accessibilityLabel="Seating capacity" value={tableCapacity} onChangeText={setTableCapacity} placeholder="4" placeholderTextColor={Colors.muted} keyboardType="number-pad" style={[styles.input, styles.capacityInput]} />
              <PrimaryButton label="Add table" onPress={saveTable} />
            </View>
            {floorError ? <Text style={styles.errorText}>{floorError}</Text> : null}
            {floorNotice ? <Text style={styles.successText}>{floorNotice}</Text> : null}
          </View>

          <View style={styles.listSection}>
            <CardHeading title="Floors & tables" description="Table numbers are assigned automatically and are shared with table management." />
            {floors.map((floor) => (
              <View key={floor.id} style={styles.floorCard}>
                <View style={styles.floorCardHeader}>
                  <Text style={styles.floorName}>{floor.name}</Text>
                  <Text style={styles.floorCount}>{floor.tables.length} {floor.tables.length === 1 ? 'TABLE' : 'TABLES'}</Text>
                </View>
                {floor.tables.length > 0 ? (
                  <View style={styles.tableChips}>{floor.tables.map((table) => <View key={table.number} style={styles.tableChip}><Text style={styles.tableChipName}>{tableName(table.number)}</Text><Text style={styles.tableChipCapacity}>{table.capacity} seats</Text></View>)}</View>
                ) : <Text style={styles.emptyFloor}>No tables yet. Add one above.</Text>}
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <View style={styles.summaryCard}><Text style={styles.summaryLabel}>{label}</Text><View style={styles.summaryValues}><Text style={styles.summaryValue}>{value}</Text><Text style={styles.summaryDetail}>{detail}</Text></View></View>;
}

function CardHeading({ title, description }: { title: string; description: string }) {
  return <View style={styles.cardHeading}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardDescription}>{description}</Text></View>;
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.tab, active && styles.tabActive]}><Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text></Pressable>;
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}><Text style={styles.primaryButtonText}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.canvas },
  page: { width: '100%', maxWidth: 1320, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 28, paddingBottom: 42, gap: 20 },
  pageMobile: { paddingHorizontal: 16, paddingTop: 20, gap: 16 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  pageHeaderMobile: { alignItems: 'flex-start' },
  headerCopy: { flex: 1 },
  eyebrow: { color: Colors.brand, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  title: { marginTop: 6, color: Colors.ink, fontSize: 26, fontWeight: '700' },
  titleMobile: { fontSize: 24 },
  description: { marginTop: 6, color: Colors.muted, fontSize: 14, lineHeight: 20 },
  headerMark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: Colors.accentSoft },
  headerMarkText: { color: '#9A7109', fontSize: 25, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 12 },
  statsMobile: { gap: 8 },
  summaryCard: { flex: 1, minHeight: 82, padding: 14, justifyContent: 'space-between', borderRadius: 12, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  summaryLabel: { color: Colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  summaryValues: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  summaryValue: { color: Colors.ink, fontSize: 23, fontWeight: '700' },
  summaryDetail: { color: Colors.muted, fontSize: 11 },
  tabs: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 11, backgroundColor: '#E8EDF5' },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: 8 },
  tabActive: { backgroundColor: Colors.surface, shadowColor: '#17233B', shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  tabText: { color: Colors.muted, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: Colors.brand },
  contentLayout: { gap: 16 },
  contentLayoutWide: { flexDirection: 'row', alignItems: 'flex-start' },
  formCard: { padding: 18, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  productForm: { width: '42%', maxWidth: 480 },
  cardHeading: { marginBottom: 14 },
  cardTitle: { color: Colors.ink, fontSize: 16, fontWeight: '600' },
  cardDescription: { marginTop: 4, color: Colors.muted, fontSize: 14, lineHeight: 20 },
  label: { marginTop: 13, marginBottom: 6, color: Colors.ink, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  input: { minHeight: 42, paddingHorizontal: 11, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: '#FFFFFF', color: Colors.ink, fontSize: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { minHeight: 30, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.brand, backgroundColor: Colors.brandSoft },
  chipText: { color: Colors.muted, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: Colors.brand },
  portionHeading: { marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  addPortion: { minHeight: 28, justifyContent: 'center', paddingHorizontal: 8 },
  addPortionText: { color: Colors.brand, fontSize: 12, fontWeight: '500' },
  portionRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 7 },
  portionName: { flex: 1 },
  portionPrice: { width: 104 },
  removePortion: { width: 30, height: 36, alignItems: 'center', justifyContent: 'center' },
  removePortionText: { color: Colors.red, fontSize: 20, fontWeight: '700' },
  vegetarianOption: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 7, paddingVertical: 5 },
  checkbox: { width: 17, height: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border, borderRadius: 4 },
  checkboxChecked: { borderColor: Colors.green, backgroundColor: Colors.green },
  checkmark: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  vegetarianText: { color: Colors.ink, fontSize: 12, fontWeight: '600' },
  errorText: { marginTop: 10, color: Colors.red, fontSize: 11 },
  successText: { marginTop: 10, color: Colors.green, fontSize: 12, fontWeight: '700' },
  primaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 8, backgroundColor: Colors.brand },
  primaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
  buttonPressed: { opacity: 0.78 },
  listSection: { flex: 1, minWidth: 0, gap: 8 },
  productCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 13, borderRadius: 11, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  foodMarker: { width: 11, height: 11, marginTop: 3, borderWidth: 1, borderColor: Colors.green, borderRadius: 3 },
  foodMarkerNonVeg: { borderColor: Colors.red },
  productInfo: { flex: 1 },
  productName: { color: Colors.ink, fontSize: 12, fontWeight: '700' },
  productCategory: { marginTop: 2, color: Colors.muted, fontSize: 10 },
  priceList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  priceTag: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: Colors.brandSoft, color: Colors.brand, fontSize: 12, fontWeight: '700' },
  inlineForm: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inlineInput: { flex: 1 },
  capacityInput: { width: 100 },
  divider: { height: 1, marginVertical: 20, backgroundColor: Colors.border },
  floorChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 7 },
  floorCard: { padding: 14, borderRadius: 11, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  floorCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
  floorName: { color: Colors.ink, fontSize: 13, fontWeight: '700' },
  floorCount: { color: Colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  tableChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  tableChip: { minWidth: 100, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: Colors.canvas },
  tableChipName: { color: Colors.ink, fontSize: 12, fontWeight: '700' },
  tableChipCapacity: { marginTop: 2, color: Colors.muted, fontSize: 9 },
  emptyFloor: { color: Colors.muted, fontSize: 11 },
});

