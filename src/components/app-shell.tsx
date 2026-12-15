import { Link, Stack, usePathname, useRouter, type Href } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Children, type ComponentProps, useEffect, useState } from 'react';
import { Pressable, ScrollView as NativeScrollView, StyleSheet, View as NativeView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { canAccessRoute, homeForRole, useAuth } from '@/components/auth-state';
import { LoginScreen } from '@/components/login-screen';
import { BrandSplashScreen } from '@/components/brand-splash-screen';
import { usePosFlow } from '@/components/pos-flow-state';
import { AppTextInput as TextInput } from '@/components/ui/app-text-input';
import { navigationItems } from '@/constants/navigation';
import { Colors, Fonts, Layout } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { AppText as Text } from '@/components/ui/app-text';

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

const headerLinks = [
  { label: 'Add restaurant', href: '/restaurant', icon: 'storefront', iosIcon: 'building.2.fill' },
  { label: 'Add kitchen', href: '/kitchens', icon: 'countertops', iosIcon: 'flame.fill' },
  { label: 'Entity management', href: '/management', icon: 'account_tree', iosIcon: 'person.3.fill' },
] as const;

type NavEntry = { label: string; href: string; icon: string; iosIcon: string };
const waiterNavigation: NavEntry[] = [
  { label: 'Quick Bill', href: '/order-creation', icon: 'add_circle', iosIcon: 'plus.circle.fill' },
  { label: 'Billing Management', href: '/orders-billing', icon: 'receipt_long', iosIcon: 'receipt' },
  { label: 'Reports', href: '/reports', icon: 'bar_chart', iosIcon: 'chart.bar.fill' },
];

function AppIcon({ name, iosName, color, size = 20 }: { name: string; iosName: string; color: string; size?: number }) {
  return <SymbolView name={{ ios: iosName, android: name, web: name } as SymbolViewProps['name']} tintColor={color} size={size} />;
}

function NavItem({ item, active, compact = false, collapsed = false, onNavigate }: { item: NavEntry; active: boolean; compact?: boolean; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <Link href={item.href as Href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: active }} onPress={onNavigate} style={({ pressed }) => StyleSheet.flatten([
        compact ? styles.mobileNavItem : styles.navItem,
        collapsed && styles.navItemCollapsed,
        active && (compact ? styles.mobileNavActive : styles.navActive),
        pressed && styles.pressed,
      ])}>
        <View style={[styles.navContent, compact && styles.navContentMobile, collapsed && styles.navContentCollapsed]}>
          <AppIcon name={item.icon} iosName={item.iosIcon} color={active ? Colors.brand : Colors.sidebarMuted} size={compact ? 19 : 20} />
          {!collapsed && <Text style={[compact ? styles.mobileNavLabel : styles.navLabel, active && (compact ? styles.mobileNavLabelActive : styles.navLabelActive)]}>{compact ? item.label.split(' ')[0] : item.label}</Text>}
        </View>
        {active && !compact && !collapsed && <View style={styles.navAccent} />}
      </Pressable>
    </Link>
  );
}

export function AppShell() {
  const { isMobile, isCompact } = useBreakpoint();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { newOrder } = usePosFlow();
  const [search, setSearch] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const roleNavigation: NavEntry[] = user ? user.role === 'waiter' ? waiterNavigation : navigationItems.filter((item) => canAccessRoute(user.role, item.href)) : [];
  const activeItem = roleNavigation.find((item) => item.href === pathname) ?? roleNavigation[0] ?? navigationItems[0];
  const sidebarCollapsed = sidebarOverride ?? isCompact;
  const moreItems = user?.role === 'waiter' ? roleNavigation.slice(1) : roleNavigation.slice(4);
  const moreIsActive = moreItems.some((item) => item.href === pathname);
  const signOut = () => {
    logout();
    router.replace('/' as Href);
  };

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (user && !canAccessRoute(user.role, pathname)) router.replace(homeForRole(user.role) as Href);
  }, [pathname, router, user]);

  if (!user) {
    if (!showSplash) return <LoginScreen />;
    return (
      <View style={styles.loginSplashContainer}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.hiddenLogin}>
          <LoginScreen />
        </View>
        <BrandSplashScreen />
      </View>
    );
  }
  if (!canAccessRoute(user.role, pathname)) return null;

  return (
    <SafeAreaView style={styles.safe} edges={isMobile ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}>
      <View style={styles.app}>
        {!isMobile && (
          <View style={[styles.sidebar, sidebarCollapsed && styles.sidebarCompact]}>
            <View style={[styles.brandHeader, sidebarCollapsed && styles.brandHeaderCompact]}>
              <Link href="/" asChild>
                <Pressable style={StyleSheet.flatten([styles.brand, sidebarCollapsed && styles.brandCompact])} accessibilityRole="button">
                  <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
                  {!sidebarCollapsed && <View><Text style={styles.brandName}>SMAKET SOLUTIONS</Text><Text style={styles.brandCaption}>RESTAURANT POS</Text></View>}
                </Pressable>
              </Link>
              <Pressable accessibilityRole="button" accessibilityLabel={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onPress={() => setSidebarOverride(!sidebarCollapsed)} style={styles.collapseButton}>
                <AppIcon name={sidebarCollapsed ? 'left_panel_open' : 'left_panel_close'} iosName={sidebarCollapsed ? 'sidebar.right' : 'sidebar.left'} color={Colors.sidebarMuted} size={17} />
              </Pressable>
            </View>
            <View style={[styles.restaurantPicker, sidebarCollapsed && styles.restaurantPickerCompact]}>
              <View style={styles.restaurantIcon}><AppIcon name="storefront" iosName="building.2.fill" color={Colors.accent} size={18} /></View>
              {!sidebarCollapsed && <View style={styles.restaurantCopy}><Text style={styles.restaurantName}>All restaurants</Text><Text style={styles.restaurantLocation}>The Golden Fork · Bengaluru</Text></View>}
              {!sidebarCollapsed && <AppIcon name="expand_more" iosName="chevron.down" color={Colors.sidebarMuted} size={17} />}
            </View>
            {!sidebarCollapsed && <Text style={styles.navHeading}>WORKSPACE</Text>}
            <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.navList}>
              {roleNavigation.map((item) => <NavItem key={item.href} item={item} active={activeItem.href === item.href} collapsed={sidebarCollapsed} />)}
              {user.role === 'waiter' && <Pressable accessibilityRole="button" accessibilityLabel="Day End and logout" onPress={signOut} style={({ pressed }) => StyleSheet.flatten([styles.logoutNavItem, pressed && styles.pressed])}><AppIcon name="logout" iosName="rectangle.portrait.and.arrow.right" color={Colors.sidebarMuted} size={19} />{!sidebarCollapsed && <Text style={styles.logoutNavText}>Day End / Logout</Text>}</Pressable>}
            </ScrollView>
            <View style={[styles.sidebarFooter, sidebarCollapsed && styles.sidebarFooterCompact]}>
              <View style={styles.helpIcon}><AppIcon name="help" iosName="questionmark" color={Colors.accent} size={18} /></View>
              {!sidebarCollapsed && <View><Text style={styles.helpTitle}>Need a hand?</Text><Text style={styles.helpSubtitle}>Visit our help center</Text></View>}
              {!sidebarCollapsed && <AppIcon name="arrow_forward" iosName="arrow.up.right" color={Colors.sidebarMuted} size={16} />}
            </View>
            <View style={[styles.profile, sidebarCollapsed && styles.profileCompact]}>
              <View style={styles.avatar}><Text style={styles.avatarText}>AS</Text></View>
              {!sidebarCollapsed && <View style={styles.profileCopy}><Text style={styles.profileName}>{user.name}</Text><Text style={styles.profileRole}>{user.title}</Text></View>}
              <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={signOut} style={styles.signOut}><Text style={styles.signOutText}>↪</Text></Pressable>
              {!sidebarCollapsed && <AppIcon name="more_horiz" iosName="ellipsis" color={Colors.sidebarMuted} size={18} />}
            </View>
          </View>
        )}

        <View style={styles.main}>
          <View style={[styles.topbar, isCompact && styles.topbarCompact]}>
            {isMobile ? (
              <View style={styles.mobileBrand}><View style={styles.brandMarkSmall}><Text style={styles.brandMarkSmallText}>S</Text></View><Text numberOfLines={1} style={styles.brandNameMobile}>SMAKET SOLUTIONS</Text></View>
            ) : (
              <View style={styles.breadcrumb}><Text style={styles.breadcrumbMuted}>Workspace</Text><Text style={styles.breadcrumbSlash}>/</Text><Text style={styles.breadcrumbCurrent}>{activeItem.label}</Text></View>
            )}
            <View style={styles.topActions}>
              {!isCompact && <View style={styles.searchBox}><AppIcon name="search" iosName="magnifyingglass" color={Colors.muted} size={18} /><TextInput value={search} onChangeText={setSearch} placeholder="Search anything..." placeholderTextColor={Colors.muted} style={styles.searchInput} returnKeyType="search" /></View>}
              {user.role === 'waiter' && !isMobile && <><Link href={'/online-orders' as Href} asChild><Pressable accessibilityRole="button" style={({ pressed }) => StyleSheet.flatten([styles.headerLink, pressed && styles.pressed])}><AppIcon name="shopping_bag" iosName="bag.fill" color={Colors.brand} size={17} /><Text style={styles.headerLinkText}>Online Orders</Text></Pressable></Link><Link href={'/table-management' as Href} asChild><Pressable accessibilityRole="button" style={({ pressed }) => StyleSheet.flatten([styles.serviceHeaderButton, pressed && styles.pressed])}><Text style={styles.serviceHeaderText}>Dine In</Text></Pressable></Link><Pressable accessibilityRole="button" onPress={() => { newOrder(null, 'Delivery'); router.push('/order-creation' as Href); }} style={({ pressed }) => StyleSheet.flatten([styles.serviceHeaderButton, pressed && styles.pressed])}><Text style={styles.serviceHeaderText}>Delivery</Text></Pressable><Pressable accessibilityRole="button" onPress={() => { newOrder(null, 'Pick Up'); router.push('/order-creation' as Href); }} style={({ pressed }) => StyleSheet.flatten([styles.serviceHeaderButton, pressed && styles.pressed])}><Text style={styles.serviceHeaderText}>Pick Up</Text></Pressable></>}
              {user.role === 'admin' && !isCompact && headerLinks.map((item) => <Link key={item.href} href={item.href as Href} asChild><Pressable accessibilityRole="button" accessibilityLabel={item.label} style={({ pressed }) => StyleSheet.flatten([styles.headerLink, pressed && styles.pressed])}><AppIcon name={item.icon} iosName={item.iosIcon} color={Colors.brand} size={18} /><Text style={styles.headerLinkText}>{item.label}</Text></Pressable></Link>)}
              {user.role === 'admin' && isCompact && !isMobile && headerLinks.map((item) => <Link key={item.href} href={item.href as Href} asChild><Pressable accessibilityRole="button" accessibilityLabel={item.label} style={({ pressed }) => StyleSheet.flatten([styles.headerIconLink, pressed && styles.pressed])}><AppIcon name={item.icon} iosName={item.iosIcon} color={Colors.brand} size={18} /></Pressable></Link>)}
              {isMobile && <Link href={(user.role === 'waiter' ? '/table-management' : '/order-creation') as Href} asChild><Pressable accessibilityRole="button" style={({ pressed }) => StyleSheet.flatten([styles.mobileNewOrder, pressed && styles.pressed])}><AppIcon name={user.role === 'waiter' ? 'table_restaurant' : 'add'} iosName={user.role === 'waiter' ? 'tablecells' : 'plus'} color={Colors.surface} size={16} /><Text style={styles.mobileNewOrderText}>{user.role === 'waiter' ? 'Dine In' : 'New order'}</Text></Pressable></Link>}
              <Pressable accessibilityLabel="Notifications" style={styles.iconButton}><AppIcon name="notifications_none" iosName="bell" color={Colors.ink} size={20} /><View style={styles.notificationDot} /></Pressable>
              {isMobile && <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={signOut} style={styles.avatarMobile}><Text style={styles.avatarText}>{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</Text></Pressable>}
              {!isMobile && user.role !== 'waiter' && <Link href={'/order-creation' as Href} asChild><Pressable style={({ pressed }) => StyleSheet.flatten([styles.addButton, pressed && styles.pressed])}><AppIcon name="add" iosName="plus" color={Colors.surface} size={19} /><Text style={styles.addButtonText}>New order</Text></Pressable></Link>}
            </View>
          </View>
          {isMobile && user.role === 'waiter' && <View style={styles.waiterServiceBar}><Link href={'/online-orders' as Href} asChild><Pressable style={styles.waiterServiceItem}><Text style={styles.waiterServiceText}>Online Orders</Text></Pressable></Link><Link href={'/table-management' as Href} asChild><Pressable style={StyleSheet.flatten([styles.waiterServiceItem, styles.waiterServiceActive])}><Text style={[styles.waiterServiceText, styles.waiterServiceTextActive]}>Dine In</Text></Pressable></Link><Pressable style={styles.waiterServiceItem} onPress={() => { newOrder(null, 'Delivery'); router.push('/order-creation' as Href); }}><Text style={styles.waiterServiceText}>Delivery</Text></Pressable><Pressable style={styles.waiterServiceItem} onPress={() => { newOrder(null, 'Pick Up'); router.push('/order-creation' as Href); }}><Text style={styles.waiterServiceText}>Pick Up</Text></Pressable></View>}
          <View style={styles.routeArea}><Stack screenOptions={{ headerShown: false, animation: 'fade' }} /></View>
          {isMobile && <View style={styles.mobileNavWrap}>
            {moreOpen && <ScrollView style={styles.moreMenu} showsVerticalScrollIndicator={false}>{moreItems.map((item) => <Link key={item.href} href={item.href as Href} asChild><Pressable accessibilityRole="button" accessibilityState={{ selected: pathname === item.href }} onPress={() => setMoreOpen(false)} style={({ pressed }) => StyleSheet.flatten([styles.moreMenuItem, pathname === item.href && styles.moreMenuItemActive, pressed && styles.pressed])}><AppIcon name={item.icon} iosName={item.iosIcon} color={pathname === item.href ? Colors.brand : Colors.muted} size={18} /><Text style={[styles.moreMenuLabel, pathname === item.href && styles.moreMenuLabelActive]}>{item.label}</Text></Pressable></Link>)}</ScrollView>}
            <View style={styles.mobileNav}>
              {roleNavigation.slice(0, 4).map((item) => <NavItem key={item.href} compact item={item} active={activeItem.href === item.href} />)}
              <Pressable accessibilityRole="button" accessibilityLabel="More navigation" accessibilityState={{ selected: moreIsActive || moreOpen }} onPress={() => setMoreOpen((open) => !open)} style={[styles.mobileNavItem, (moreIsActive || moreOpen) && styles.mobileNavActive]}>
                <AppIcon name="more_horiz" iosName="ellipsis" color={moreIsActive || moreOpen ? Colors.brand : Colors.muted} size={19} /><Text style={[styles.mobileNavLabel, (moreIsActive || moreOpen) && styles.mobileNavLabelActive]}>More</Text>
              </Pressable>
            </View>
          </View>}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loginSplashContainer: { flex: 1, position: 'relative' }, hiddenLogin: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.canvas }, app: { flex: 1, flexDirection: 'row', backgroundColor: Colors.canvas },
  sidebar: { width: Layout.sidebarWidth, backgroundColor: Colors.sidebar, paddingHorizontal: 18, paddingTop: 23, paddingBottom: 16 }, sidebarCompact: { width: Layout.compactSidebarWidth, paddingHorizontal: 9, paddingTop: 16 },
  brandHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 27 }, brandHeaderCompact: { flexDirection: 'column', marginBottom: 18 }, collapseButton: { width: 30, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#1B2A47' },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 6 }, brandCompact: { flex: 0, justifyContent: 'center', paddingHorizontal: 0 },
  brandMark: { width: 39, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accent },
  brandMarkText: { color: Colors.sidebar, fontSize: 24, fontWeight: '700' }, brandName: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', letterSpacing: 0.2 },
  brandCaption: { color: Colors.sidebarMuted, fontSize: 12, letterSpacing: 1.5, fontWeight: '700', marginTop: 2 },
  restaurantPicker: { minHeight: 62, borderRadius: 13, borderWidth: 1, borderColor: '#34405A', backgroundColor: '#1B2A47', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, marginBottom: 30 }, restaurantPickerCompact: { minHeight: 48, paddingHorizontal: 0, justifyContent: 'center', marginBottom: 18 },
  restaurantIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#2A3854' }, restaurantCopy: { flex: 1 },
  restaurantName: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' }, restaurantLocation: { color: Colors.sidebarMuted, fontSize: 12, marginTop: 4 },
  navHeading: { color: '#A8B5CA', fontSize: 12, letterSpacing: 1.2, fontWeight: '700', paddingLeft: 11, marginBottom: 10 }, navScroll: { flex: 1, minHeight: 0 }, navList: { gap: 9, paddingBottom: 12 }, logoutNavItem: { minHeight: 42, borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, marginTop: 6 }, logoutNavText: { color: Colors.sidebarMuted, fontSize: 14, fontWeight: '600' },
  navItem: { width: '100%', alignSelf: 'stretch', minHeight: 45, borderRadius: 10, flexDirection: 'row', flexWrap: 'nowrap', justifyContent: 'flex-start', alignItems: 'center', paddingHorizontal: 12, position: 'relative' }, navItemCollapsed: { justifyContent: 'center', paddingHorizontal: 0 }, navActive: { backgroundColor: '#263A5E' }, navAccent: { position: 'absolute', left: 0, top: 13, height: 19, width: 3, borderRadius: 2, backgroundColor: Colors.accent },
  navContent: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 13 }, navContentMobile: { flex: 0, flexDirection: 'column', justifyContent: 'center', gap: 3 }, navContentCollapsed: { flex: 0, justifyContent: 'center', gap: 0 },
  navLabel: { flex: 1, flexShrink: 1, color: '#C0CADD', fontSize: 15, lineHeight: 21, fontWeight: '500' }, navLabelActive: { color: '#FFFFFF', fontWeight: '700' },
  sidebarFooter: { marginTop: 10, marginBottom: 15, backgroundColor: '#1B2A47', borderColor: '#34405A', borderWidth: 1, borderRadius: 12, minHeight: 65, paddingHorizontal: 10, alignItems: 'center', flexDirection: 'row', gap: 9 }, sidebarFooterCompact: { justifyContent: 'center', paddingHorizontal: 0 },
  helpIcon: { width: 34, height: 34, backgroundColor: '#2B3954', borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, helpTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' }, helpSubtitle: { color: Colors.sidebarMuted, fontSize: 12, marginTop: 4 },
  profile: { borderTopColor: '#34405A', borderTopWidth: 1, paddingTop: 15, flexDirection: 'row', alignItems: 'center', gap: 10 }, profileCompact: { justifyContent: 'center', paddingTop: 12 }, avatar: { width: 35, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3D5B0' }, avatarText: { color: '#704C2C', fontSize: 12, fontWeight: '700' }, profileCopy: { flex: 1 }, profileName: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' }, profileRole: { color: Colors.sidebarMuted, fontSize: 12, marginTop: 3 },
  signOut: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#2B3954' }, signOutText: { color: Colors.sidebarMuted, fontSize: 17, fontWeight: '700' },
  main: { flex: 1, minWidth: 0 }, topbar: { minHeight: 70, backgroundColor: Colors.surface, borderBottomWidth: 2, borderBottomColor: Colors.accent, paddingHorizontal: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, topbarCompact: { paddingHorizontal: 14, gap: 7 },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', gap: 10 }, breadcrumbMuted: { color: Colors.muted, fontSize: 14 }, breadcrumbSlash: { color: '#B5BECD', fontSize: 14 }, breadcrumbCurrent: { color: Colors.ink, fontSize: 14, fontWeight: '700' }, topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchBox: { height: 41, width: 205, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, gap: 8, marginRight: 4 }, searchInput: { flex: 1, color: Colors.ink, fontSize: 14, fontFamily: Fonts.sans, paddingVertical: 0 },
  iconButton: { width: 39, height: 39, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', position: 'relative' }, notificationDot: { position: 'absolute', right: 9, top: 8, width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.red, borderWidth: 1, borderColor: Colors.surface },
  headerLink: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 6 }, headerLinkText: { color: Colors.ink, fontSize: 12, fontWeight: '500' }, headerIconLink: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9 }, serviceHeaderButton: { minHeight: 35, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 7, backgroundColor: Colors.brandSoft }, serviceHeaderText: { color: Colors.brand, fontSize: 12, fontWeight: '500' }, waiterServiceBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', minHeight: 42, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border }, waiterServiceItem: { paddingHorizontal: 8, paddingVertical: 8 }, waiterServiceActive: { borderBottomWidth: 2, borderBottomColor: Colors.brand }, waiterServiceText: { color: Colors.muted, fontSize: 12, fontWeight: '500' }, waiterServiceTextActive: { color: Colors.brand },
  addButton: { height: 42, borderRadius: 10, paddingHorizontal: 14, backgroundColor: Colors.brand, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, addButtonText: { color: Colors.surface, fontSize: 13, fontWeight: '500' }, pressed: { opacity: 0.75 },
  routeArea: { flex: 1 }, mobileBrand: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }, brandMarkSmall: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accent }, brandMarkSmallText: { color: Colors.sidebar, fontSize: 19, fontWeight: '700' }, brandNameMobile: { flexShrink: 1, color: Colors.ink, fontSize: 12, fontWeight: '700' }, avatarMobile: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3D5B0' },
  mobileNewOrder: { height: 35, paddingHorizontal: 9, borderRadius: 9, backgroundColor: Colors.brand, flexDirection: 'row', alignItems: 'center', gap: 3 }, mobileNewOrderText: { color: Colors.surface, fontSize: 12, fontWeight: '500' }, mobileNavWrap: { position: 'relative', zIndex: 2 }, mobileNav: { minHeight: 63, paddingHorizontal: 7, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }, mobileNavItem: { minWidth: 55, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 10, paddingHorizontal: 6 }, mobileNavActive: { backgroundColor: Colors.accentSoft }, mobileNavLabel: { fontSize: 12, color: Colors.muted, fontWeight: '600' }, mobileNavLabelActive: { color: Colors.brand, fontWeight: '700' }, moreMenu: { position: 'absolute', bottom: 69, right: 12, width: 235, height: 368, maxHeight: 390, padding: 8, backgroundColor: Colors.surface, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, shadowColor: '#10203A', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }, moreMenuItem: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 10, borderRadius: 9 }, moreMenuItemActive: { backgroundColor: Colors.brandSoft }, moreMenuLabel: { color: Colors.ink, fontSize: 13, fontWeight: '600' }, moreMenuLabelActive: { color: Colors.brand, fontWeight: '700' },
});
