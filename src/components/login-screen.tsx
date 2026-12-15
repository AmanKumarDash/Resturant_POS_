import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { demoUsers, useAuth, type UserRole } from '@/components/auth-state';
import { AppText as Text } from '@/components/ui/app-text';
import { AppTextInput as TextInput } from '@/components/ui/app-text-input';
import { Colors } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';

const roleCopy: Record<UserRole, { heading: string; access: string; icon: string }> = {
  admin: { heading: 'Admin', access: 'All restaurant pages, reports and configuration', icon: '✦' },
  waiter: { heading: 'Waiter', access: 'Tables, orders, KOTs and settlement', icon: '♙' },
  kitchen: { heading: 'Kitchen', access: 'KOT queue and kitchen display', icon: '♨' },
};

export function LoginScreen() {
  const { isMobile } = useBreakpoint();
  const { login, loginAs } = useAuth();
  const [email, setEmail] = useState('admin@bistroly.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const handleLogin = () => setError(login(email, password) ? '' : 'Email or password is incorrect. Try one of the demo users below.');
  return <ScrollView style={styles.scroll} contentContainerStyle={[styles.page, isMobile && styles.pageMobile]} keyboardShouldPersistTaps="handled">
    <View style={[styles.layout, isMobile && styles.layoutMobile]}>
      <View style={styles.brandPanel}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
        <Text style={styles.brandName}>SMAKET SOLUTIONS</Text>
        <Text style={styles.brandCaption}>RESTAURANT POS</Text>
        <View style={styles.brandRule} />
        <Text style={styles.brandTitle}>One restaurant.{ '\n' }Three focused workflows.</Text>
        <Text style={styles.brandDescription}>Sign in as an administrator, waiter or kitchen team member to see the screens made for each role.</Text>
        <View style={styles.steps}><Step number="01" title="Waiter" detail="Seat guests, create orders and settle bills." /><Step number="02" title="Kitchen" detail="Receive KOTs and mark food ready." /><Step number="03" title="Admin" detail="Monitor sales, staff and restaurant setup." /></View>
      </View>
      <View style={styles.loginPanel}>
        <Text style={styles.eyebrow}>WELCOME BACK</Text>
        <Text style={styles.heading}>Sign in to your workspace</Text>
        <Text style={styles.subheading}>Use a demo account to preview role-based access.</Text>
        {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
        <Text style={styles.label}>EMAIL ADDRESS</Text>
        <TextInput accessibilityLabel="Email address" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="you@restaurant.com" placeholderTextColor={Colors.muted} style={styles.input} />
        <Text style={styles.label}>PASSWORD</Text>
        <TextInput accessibilityLabel="Password" autoCapitalize="none" secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={handleLogin} placeholder="Enter password" placeholderTextColor={Colors.muted} style={styles.input} />
        <Pressable accessibilityRole="button" onPress={handleLogin} style={({ pressed }) => [styles.signInButton, pressed && styles.pressed]}><Text style={styles.signInText}>Sign in</Text><Text style={styles.signInArrow}>→</Text></Pressable>
        <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>QUICK DEMO LOGIN</Text><View style={styles.dividerLine} /></View>
        <View style={styles.demoList}>{demoUsers.map((demo) => {
          const copy = roleCopy[demo.role];
          return <Pressable key={demo.role} accessibilityRole="button" accessibilityLabel={`Continue as ${copy.heading}`} onPress={() => loginAs(demo.role)} style={({ pressed }) => [styles.demoCard, pressed && styles.demoCardPressed]}>
            <View style={[styles.demoIcon, demo.role === 'admin' && styles.demoIconAdmin, demo.role === 'kitchen' && styles.demoIconKitchen]}><Text style={[styles.demoIconText, demo.role === 'admin' && styles.demoIconTextAdmin, demo.role === 'kitchen' && styles.demoIconTextKitchen]}>{copy.icon}</Text></View>
            <View style={styles.demoCopy}><Text style={styles.demoName}>Continue as {copy.heading}</Text><Text style={styles.demoAccess}>{copy.access}</Text><Text style={styles.demoEmail}>{demo.email} · {demo.password}</Text></View>
            <Text style={styles.demoArrow}>›</Text>
          </Pressable>;
        })}</View>
        <Text style={styles.demoNote}>Demo only · These accounts are hardcoded for preview and are not secure for production.</Text>
      </View>
    </View>
  </ScrollView>;
}

function Step({ number, title, detail }: { number: string; title: string; detail: string }) {
  return <View style={styles.step}><Text style={styles.stepNumber}>{number}</Text><View style={styles.stepCopy}><Text style={styles.stepTitle}>{title}</Text><Text style={styles.stepDetail}>{detail}</Text></View></View>;
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.canvas },
  page: { flexGrow: 1, minHeight: '100%', alignItems: 'center', justifyContent: 'center', padding: 28 },
  pageMobile: { padding: 12, paddingVertical: 20 },
  layout: { width: '100%', maxWidth: 1040, minHeight: 610, flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border, shadowColor: '#14213A', shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 4 },
  layoutMobile: { maxWidth: 500, minHeight: 0, flexDirection: 'column' },
  brandPanel: { flex: 0.82, minWidth: 275, padding: 34, backgroundColor: Colors.sidebar },
  brandMark: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: Colors.accent },
  brandMarkText: { color: Colors.sidebar, fontSize: 25, fontWeight: '700' },
  brandName: { marginTop: 19, color: '#FFFFFF', fontSize: 21, fontWeight: '700' },
  brandCaption: { marginTop: 3, color: Colors.sidebarMuted, fontSize: 12, letterSpacing: 2, fontWeight: '700' },
  brandRule: { width: 44, height: 3, marginTop: 25, borderRadius: 2, backgroundColor: Colors.accent },
  brandTitle: { marginTop: 19, color: '#FFFFFF', fontSize: 26, lineHeight: 32, fontWeight: '700' },
  brandDescription: { maxWidth: 340, marginTop: 10, color: '#BBC7D9', fontSize: 14, lineHeight: 20 },
  steps: { marginTop: 24, gap: 17 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  stepNumber: { color: Colors.accent, fontSize: 12, fontWeight: '700' },
  stepCopy: { flex: 1 },
  stepTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stepDetail: { marginTop: 3, color: Colors.sidebarMuted, fontSize: 14, lineHeight: 20 },
  loginPanel: { flex: 1, minWidth: 0, padding: 34, justifyContent: 'center' },
  eyebrow: { color: Colors.brand, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  heading: { marginTop: 7, color: Colors.ink, fontSize: 26, fontWeight: '700' },
  subheading: { marginTop: 5, color: Colors.muted, fontSize: 14, lineHeight: 20 },
  label: { marginTop: 17, marginBottom: 6, color: Colors.ink, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  input: { height: 42, paddingHorizontal: 11, borderWidth: 1, borderColor: Colors.border, borderRadius: 7, backgroundColor: '#FFFFFF', color: Colors.ink, fontSize: 12 },
  signInButton: { minHeight: 43, marginTop: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: Colors.brand },
  signInText: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
  signInArrow: { position: 'absolute', right: 13, color: '#FFFFFF', fontSize: 18 },
  pressed: { opacity: 0.78 },
  divider: { marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 9 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { color: Colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.7 },
  demoList: { marginTop: 10, gap: 7 },
  demoCard: { minHeight: 66, paddingHorizontal: 9, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, backgroundColor: '#FFFFFF' },
  demoCardPressed: { borderColor: Colors.brand, backgroundColor: Colors.brandSoft },
  demoIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: Colors.brandSoft },
  demoIconAdmin: { backgroundColor: Colors.accentSoft },
  demoIconKitchen: { backgroundColor: Colors.greenSoft },
  demoIconText: { color: Colors.brand, fontSize: 18, fontWeight: '700' },
  demoIconTextAdmin: { color: '#9A7109' },
  demoIconTextKitchen: { color: Colors.green },
  demoCopy: { flex: 1 },
  demoName: { color: Colors.ink, fontSize: 12, fontWeight: '500' },
  demoAccess: { marginTop: 2, color: Colors.muted, fontSize: 8 },
  demoEmail: { marginTop: 4, color: Colors.brand, fontSize: 12, fontWeight: '600' },
  demoArrow: { color: Colors.muted, fontSize: 22 },
  errorBox: { marginTop: 12, padding: 9, borderRadius: 6, backgroundColor: Colors.redSoft },
  errorText: { color: Colors.red, fontSize: 10 },
  demoNote: { marginTop: 12, color: Colors.muted, fontSize: 12, lineHeight: 13, textAlign: 'center' },
});
