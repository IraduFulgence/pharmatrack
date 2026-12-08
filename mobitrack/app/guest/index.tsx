import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, FlatList, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity,
  View, useWindowDimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CatalogueMedicine, formatRwf } from '@/src/api/marketplace/marketplaceService';
import { publicCatalogueService } from '@/src/api/public/publicCatalogueService';
import ProductImage from '@/components/marketplace/ProductImage';
import MedicineMeta from '@/components/marketplace/MedicineMeta';
import GuestAgeGate from '@/components/guest/GuestAgeGate';
import { ageSuitability } from '@/src/guest/guestAge';
import { useGuestAge } from '@/src/guest/useGuestAge';
import { PrescriptionMatchChips, ScanPrescriptionButton } from '@/components/prescription/PrescriptionScan';
import { usePrescriptionScan } from '@/src/prescription/usePrescriptionScan';

const PAGE_SIZE = 40;
const GAP = 12;
const SIDE = 16;

/** Medicine search without an account. */
export default function GuestSearchScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const cardWidth = (width - SIDE * 2 - GAP) / 2;
  const guest = useGuestAge();

  const [query, setQuery] = useState('');
  // Scan a prescription photo: the medicines on it go into the search.
  const rx = usePrescriptionScan(setQuery);
  const [medicines, setMedicines] = useState<CatalogueMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (q: string) => {
    const myId = ++requestId.current;
    try {
      const res = await publicCatalogueService.search(q, PAGE_SIZE, 0);
      if (myId !== requestId.current) return;
      setMedicines(Array.isArray(res.data) ? res.data : []);
      setError(null);
    } catch (err: any) {
      if (myId === requestId.current) setError(err?.message || t('marketplace.loadError', 'Could not load medicines.'));
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const timer = setTimeout(() => load(query), 350);
    return () => clearTimeout(timer);
  }, [query, load]);

  const renderCard = ({ item }: { item: CatalogueMedicine }) => {
    const count = Number(item.pharmacy_count || 0);
    const fit = ageSuitability(item, guest.age);
    return (
      <TouchableOpacity
        style={[styles.card, { width: cardWidth }]}
        activeOpacity={0.85}
        onPress={() => router.push({ pathname: '/guest/medicine/[id]', params: { id: String(item.medicine_id) } })}
      >
        <View>
          <ProductImage path={item.image_url} style={styles.cardImage} />
          {item.requires_prescription && <View style={styles.rxBadge}><Text style={styles.rxText}>Rx</Text></View>}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardName} numberOfLines={2}>
            {item.medicine_name}{item.strength && !item.medicine_name.includes(item.strength) ? ` ${item.strength}` : ''}
          </Text>
          <MedicineMeta
            category_name={item.category_name}
            indications={item.indications}
            min_age_years={item.min_age_years}
            max_age_years={item.max_age_years}
            maxTags={1}
          />
          {fit === 'unsuitable' && <Text style={styles.unsuitable}>{t('guest.notForYourAge', 'Not suitable for your age')}</Text>}
          <Text style={styles.cardPrice}>{t('marketplace.from', 'From')} {formatRwf(item.lowest_price)}</Text>
          <Text style={styles.cardMeta}>
            {count === 1 ? t('guest.oneAvailable', 'Available at 1 pharmacy') : t('guest.nAvailable', 'Available at {{count}} pharmacies', { count })}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <GuestAgeGate visible={guest.loaded && guest.asking} onDone={guest.done} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton} accessibilityLabel={t('common.goBack', 'Go back')}>
          <Ionicons name="arrow-back" size={24} color="#0F2926" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('guest.title', 'Find a medicine')}</Text>
        <TouchableOpacity onPress={() => router.push('/auth/login')}>
          <Text style={styles.signIn}>{t('guest.logIn', 'Log in')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#98A2B3" />
        <TextInput
          style={styles.searchInput}
          placeholder={t('guest.searchPlaceholder', 'Name, brand, or what it treats')}
          placeholderTextColor="#98A2B3"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          autoFocus
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}><Ionicons name="close-circle" size={18} color="#98A2B3" /></TouchableOpacity>
        )}
        <ScanPrescriptionButton onPress={rx.scan} busy={rx.busy} />
      </View>

      <PrescriptionMatchChips
        matches={rx.matches}
        current={query}
        onChoose={setQuery}
        onClear={rx.clear}
        busyText={rx.status === 'reading' ? t('rxScan.reading', 'Reading the prescription…') : rx.status === 'matching' ? t('rxScan.matching', 'Finding the medicines…') : null}
      />


      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#007a55" /></View>
      ) : (
        <FlatList
          data={medicines}
          keyExtractor={(m) => String(m.medicine_id)}
          renderItem={renderCard}
          numColumns={2}
          columnWrapperStyle={{ gap: GAP, paddingHorizontal: SIDE }}
          contentContainerStyle={[{ gap: GAP, paddingBottom: 24 }, medicines.length === 0 && { flexGrow: 1 }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : null}
          ListEmptyComponent={
            error ? null : (
              <View style={styles.center}>
                <MaterialCommunityIcons name="pill" size={44} color="#D0D5DD" />
                <Text style={styles.emptyText}>
                  {query ? t('marketplace.noResults', 'No medicines found.') : t('guest.nothingYet', 'No medicines available yet.')}
                </Text>
              </View>
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16,
    paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#EAECF0',
    paddingTop: Platform.OS === 'android' ? 40 : 12,
  },
  headerButton: { padding: 4, width: 40 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0F2926' },
  signIn: { color: '#007a55', fontWeight: '700', fontSize: 15 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: SIDE, marginVertical: 12,
    paddingHorizontal: 14, paddingVertical: Platform.OS === 'ios' ? 12 : 6,
    backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#EAECF0',
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0F2926' },
  card: { backgroundColor: 'white', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#EAECF0' },
  cardImage: { width: '100%', aspectRatio: 1 },
  rxBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#FEF3F2', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  rxText: { color: '#B42318', fontSize: 11, fontWeight: '800' },
  cardBody: { padding: 10, gap: 2 },
  cardName: { fontSize: 14, fontWeight: '700', color: '#0F2926', minHeight: 36 },
  unsuitable: { fontSize: 11, fontWeight: '700', color: '#B54708', marginTop: 2 },
  cardPrice: { fontSize: 14, fontWeight: '800', color: '#007a55', marginTop: 4 },
  cardMeta: { fontSize: 12, color: '#667085' },
  errorText: { color: '#B42318', marginHorizontal: SIDE, marginBottom: 8 },
  emptyText: { marginTop: 12, color: '#667085', textAlign: 'center' },
});
