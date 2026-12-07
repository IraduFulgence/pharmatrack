import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CatalogueMedicine, formatRwf } from '@/src/api/marketplace/marketplaceService';
import { Availability, publicCatalogueService } from '@/src/api/public/publicCatalogueService';
import ProductImage from '@/components/marketplace/ProductImage';
import MedicineMeta from '@/components/marketplace/MedicineMeta';
import GuestAgeGate from '@/components/guest/GuestAgeGate';
import { afterLogin, ageSuitability } from '@/src/guest/guestAge';
import { useGuestAge } from '@/src/guest/useGuestAge';

/** A medicine without an account: what it is and how widely it's available. */
export default function GuestMedicineScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const guest = useGuestAge();

  const [medicine, setMedicine] = useState<CatalogueMedicine | null>(null);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    publicCatalogueService.getMedicine(id)
      .then((res) => {
        setMedicine(res.data.medicine);
        setAvailability(res.data.availability);
      })
      .catch((err) => setError(err?.message || t('marketplace.loadError', 'Could not load this medicine.')));
  }, [id, t]);

  // After logging in or signing up, the patient lands on this medicine with pharmacies and ordering.
  const goToAccount = (path: '/auth/register' | '/auth/login') => {
    if (id) afterLogin.set(id);
    router.push(path);
  };

  const fit = medicine ? ageSuitability(medicine, guest.age) : 'ok';
  const unlocks = [
    { icon: 'map-marker-outline', text: t('guest.unlockWhere', 'See which pharmacies have it, and where') },
    { icon: 'navigation-variant-outline', text: t('guest.unlockDirections', 'Get directions to the nearest one') },
    { icon: 'cart-outline', text: t('guest.unlockOrder', "Order and collect when it's ready") },
    { icon: 'message-outline', text: t('guest.unlockChat', 'Message pharmacies') },
  ] as const;

  return (
    <SafeAreaView style={styles.container}>
      <GuestAgeGate visible={guest.loaded && guest.asking} onDone={guest.done} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerButton} accessibilityLabel={t('common.goBack', 'Go back')}>
          <Ionicons name="arrow-back" size={24} color="#0F2926" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{medicine?.medicine_name || ''}</Text>
        <View style={styles.headerButton} />
      </View>

      {error ? (
        <View style={styles.center}><Text style={styles.errorText}>{error}</Text></View>
      ) : !medicine || !availability ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#007a55" /></View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <ProductImage path={medicine.image_url} style={styles.hero} iconSize={72} />
          <View style={styles.info}>
            <Text style={styles.name}>
              {medicine.medicine_name}{medicine.strength && !medicine.medicine_name.includes(medicine.strength) ? ` ${medicine.strength}` : ''}
            </Text>
            <Text style={styles.meta}>{[medicine.generic_name, medicine.brand_name, medicine.dosage_form].filter(Boolean).join(' · ')}</Text>
            <MedicineMeta
              category_name={medicine.category_name}
              indications={medicine.indications}
              min_age_years={medicine.min_age_years}
              max_age_years={medicine.max_age_years}
              maxTags={6}
            />
            {medicine.requires_prescription && (
              <View style={styles.rxNote}>
                <Ionicons name="document-text-outline" size={16} color="#B42318" />
                <Text style={styles.rxNoteText}>
                  {t('guest.rxNote', "Prescription needed. You'll give your prescription number or a photo of it when ordering.")}
                </Text>
              </View>
            )}
            {medicine.description ? <Text style={styles.description}>{medicine.description}</Text> : null}
            {medicine.dosage_notes && fit === 'ok' ? (
              <Text style={styles.dosage}>
                {t('guest.usualDosage', 'Usual dosage')}: {medicine.dosage_notes} {t('guest.followAdvice', "Follow your doctor's or pharmacist's advice.")}
              </Text>
            ) : null}
          </View>

          {fit === 'unsuitable' ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                {t('guest.unsuitable', "This medicine isn't suitable for your age. Ask a pharmacist or doctor about alternatives.")}
              </Text>
            </View>
          ) : fit === 'unknown' ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                {t('guest.addDob', 'Add your date of birth to see whether this medicine is suitable for you.')}
              </Text>
              <TouchableOpacity style={styles.noticeButton} onPress={guest.ask}>
                <Text style={styles.noticeButtonText}>{t('guest.addDobButton', 'Add date of birth')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.availability}>
                <MaterialCommunityIcons name="storefront-outline" size={22} color="#007a55" />
                <View style={{ flex: 1 }}>
                  {availability.in_stock ? (
                    <>
                      <Text style={styles.availabilityTitle}>
                        {availability.pharmacy_count === 1
                          ? t('guest.oneAvailable', 'Available at 1 pharmacy')
                          : t('guest.nAvailable', 'Available at {{count}} pharmacies', { count: availability.pharmacy_count })}
                      </Text>
                      <Text style={styles.availabilityPrice}>
                        {availability.lowest_price === availability.highest_price
                          ? formatRwf(availability.lowest_price)
                          : `${formatRwf(availability.lowest_price)} – ${formatRwf(availability.highest_price)}`}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.availabilityTitle}>{t('guest.noneInStock', 'No pharmacy has this medicine in stock right now.')}</Text>
                  )}
                </View>
              </View>

              {availability.in_stock && (
                <View style={styles.prompt}>
                  <View style={styles.promptHeader}>
                    <Ionicons name="lock-closed" size={18} color="#007a55" />
                    <Text style={styles.promptTitle}>{t('guest.seeWhere', 'See where to get it')}</Text>
                  </View>
                  <Text style={styles.promptBody}>{t('guest.createToUnlock', 'Create a free account to:')}</Text>
                  {unlocks.map((u) => (
                    <View key={u.text} style={styles.unlockRow}>
                      <MaterialCommunityIcons name={u.icon} size={18} color="#007a55" />
                      <Text style={styles.unlockText}>{u.text}</Text>
                    </View>
                  ))}
                  <TouchableOpacity style={styles.primary} onPress={() => goToAccount('/auth/register')}>
                    <Text style={styles.primaryText}>{t('guest.createAccount', 'Create free account')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.secondary} onPress={() => goToAccount('/auth/login')}>
                    <Text style={styles.secondaryText}>{t('guest.logIn', 'Log in')}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>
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
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: '#0F2926' },
  hero: { width: '100%', height: 220 },
  info: { padding: 16, gap: 6, backgroundColor: 'white' },
  name: { fontSize: 22, fontWeight: '800', color: '#0F2926' },
  meta: { fontSize: 14, color: '#667085' },
  rxNote: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: '#FEF3F2' },
  rxNoteText: { flex: 1, color: '#B42318', fontSize: 13 },
  description: { fontSize: 14, color: '#344054', marginTop: 6, lineHeight: 20 },
  dosage: { fontSize: 13, color: '#344054', marginTop: 6, backgroundColor: '#F2F4F7', padding: 10, borderRadius: 10 },
  notice: { margin: 16, padding: 14, borderRadius: 14, backgroundColor: '#FFFAEB', gap: 10 },
  noticeText: { color: '#B54708', fontSize: 14, lineHeight: 20 },
  noticeButton: { alignSelf: 'flex-start', backgroundColor: '#93370D', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  noticeButtonText: { color: 'white', fontWeight: '700', fontSize: 13 },
  availability: {
    flexDirection: 'row', alignItems: 'center', gap: 12, margin: 16, marginBottom: 0, padding: 14,
    backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#EAECF0',
  },
  availabilityTitle: { fontSize: 15, fontWeight: '700', color: '#0F2926' },
  availabilityPrice: { fontSize: 14, color: '#475467', marginTop: 2 },
  prompt: { margin: 16, padding: 16, borderRadius: 16, backgroundColor: '#ECFDF3', gap: 8 },
  promptHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  promptTitle: { fontSize: 16, fontWeight: '800', color: '#0F2926' },
  promptBody: { fontSize: 14, color: '#344054' },
  unlockRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unlockText: { flex: 1, fontSize: 14, color: '#344054' },
  primary: { marginTop: 8, backgroundColor: '#007a55', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primaryText: { color: 'white', fontWeight: '700', fontSize: 15 },
  secondary: { paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#A6D8C4', backgroundColor: 'white' },
  secondaryText: { color: '#007a55', fontWeight: '700', fontSize: 15 },
  errorText: { color: '#B42318', textAlign: 'center' },
});
