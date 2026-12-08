import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { PrescriptionMatch } from '@/src/api/public/publicCatalogueService';

/** Camera button that sits inside a search box. */
export function ScanPrescriptionButton({ onPress, busy }: { onPress: () => void; busy: boolean }) {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={busy}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={t('rxScan.title', 'Scan a prescription')}
      hitSlop={8}
    >
      {busy
        ? <ActivityIndicator size="small" color="#007a55" />
        : <MaterialCommunityIcons name="camera-document" size={22} color="#007a55" />}
    </TouchableOpacity>
  );
}

/** "From your prescription:" chips; tapping one searches for it. */
export function PrescriptionMatchChips({
  matches, current, onChoose, onClear, busyText,
}: {
  matches: PrescriptionMatch[];
  current: string;
  onChoose: (query: string) => void;
  onClear: () => void;
  /** Shown while a photo is being read. */
  busyText?: string | null;
}) {
  const { t } = useTranslation();
  if (busyText) {
    return (
      <View style={styles.busyRow}>
        <ActivityIndicator size="small" color="#007a55" />
        <Text style={styles.busyText}>{busyText}</Text>
      </View>
    );
  }
  if (matches.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="file-document-outline" size={16} color="#0B5D43" />
        <Text style={styles.label}>{t('rxScan.found', 'On your prescription:')}</Text>
        <TouchableOpacity onPress={onClear} hitSlop={8} accessibilityLabel={t('rxScan.clear', 'Clear prescription results')}>
          <MaterialCommunityIcons name="close" size={16} color="#667085" />
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {matches.map((m) => {
          const active = current.trim().toLowerCase() === m.query.toLowerCase();
          return (
            <TouchableOpacity
              key={m.query}
              style={[styles.chip, active && styles.chipActive, !m.inStock && styles.chipOut]}
              onPress={() => onChoose(m.query)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {m.query}{m.strength ? ` ${m.strength}` : ''}
              </Text>
              {!m.inStock && <Text style={styles.outText}>{t('rxScan.notInStock', 'not in stock')}</Text>}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { paddingLeft: 4, paddingVertical: 2 },
  wrap: { marginHorizontal: 16, marginBottom: 10, backgroundColor: '#ECFDF3', borderRadius: 12, padding: 10, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { flex: 1, color: '#0B5D43', fontWeight: '700', fontSize: 13 },
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: 'white',
    borderWidth: 1, borderColor: '#A6F4C5',
  },
  chipActive: { backgroundColor: '#007a55', borderColor: '#007a55' },
  chipOut: { borderStyle: 'dashed', borderColor: '#D0D5DD' },
  chipText: { color: '#0B5D43', fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: 'white' },
  outText: { color: '#98A2B3', fontSize: 10, marginTop: 1 },
  busyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 10 },
  busyText: { color: '#475467', fontSize: 13 },
});
