import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { Colors, FontWeights, Typography } from '@/constants/theme';
import { useBreakpoint } from '@/hooks/use-breakpoint';

type SectionScreenProps = { title: string; description: string; icon: string; iosIcon: string; value: string; note: string; items: string[] };

export function SectionScreen({ title, description, icon, iosIcon, value, note, items }: SectionScreenProps) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={[styles.page, isMobile && styles.pageMobile]}>
      <Text style={styles.eyebrow}>RESTAURANT WORKSPACE</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      <View style={[styles.summary, isMobile && styles.summaryMobile]}>
        <View style={styles.icon}><SymbolView name={{ ios: iosIcon, android: icon, web: icon } as SymbolViewProps['name']} tintColor={Colors.brand} size={22} /></View>
        <View style={styles.summaryCopy}><Text style={styles.summaryLabel}>TODAY</Text><Text style={styles.value}>{value}</Text><Text style={styles.note}>{note}</Text></View>
      </View>
      <Text style={styles.listTitle}>Quick overview</Text>
      {items.map((item, index) => <View key={item} style={styles.row}><View style={styles.number}><Text style={styles.numberText}>{String(index + 1).padStart(2, '0')}</Text></View><Text style={styles.rowText}>{item}</Text><SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor="#A3ADBC" size={15} /></View>)}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 1200, alignSelf: 'center', paddingHorizontal: 30, paddingTop: 30, paddingBottom: 35 }, pageMobile: { paddingHorizontal: 18, paddingTop: 24 }, eyebrow: { color: Colors.brand, fontSize: 12, letterSpacing: 1.2, fontWeight: '500' }, title: { color: Colors.ink, fontSize: Typography.pageTitle, fontWeight: FontWeights.bold, marginTop: 8 }, description: { color: Colors.muted, fontSize: Typography.body, marginTop: 7 }, summary: { marginTop: 23, maxWidth: 440, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderRadius: 15, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 15 }, summaryMobile: { maxWidth: '100%' }, icon: { width: 50, height: 50, borderRadius: 14, backgroundColor: Colors.brandSoft, alignItems: 'center', justifyContent: 'center' }, summaryCopy: { flex: 1 }, summaryLabel: { color: Colors.muted, fontSize: 12, letterSpacing: 1.1, fontWeight: '500' }, value: { color: Colors.ink, fontSize: 20, fontWeight: '600', marginTop: 3 }, note: { color: Colors.green, fontSize: 12, fontWeight: '500', marginTop: 4 }, listTitle: { color: Colors.ink, fontSize: Typography.sectionTitle, fontWeight: FontWeights.semibold, marginTop: 28, marginBottom: 9 }, row: { maxWidth: 680, minHeight: 58, paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: Colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 }, number: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }, numberText: { fontSize: 12, color: Colors.brand, fontWeight: '500' }, rowText: { flex: 1, color: '#526075', fontSize: 14, fontWeight: '400' },
});
