import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { guestDob, toIsoDate } from '@/src/guest/guestAge';

/**
 * Asked once, when a guest starts browsing. The reason given is the true, general one:
 * it isn't tied to any particular medicine.
 */
export default function GuestAgeGate({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const [date, setDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(Platform.OS === 'ios');
  const today = new Date();

  const save = async () => {
    if (!date) return;
    await guestDob.set(toIsoDate(date));
    onDone();
  };

  const skip = () => {
    guestDob.skip();
    onDone();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={skip}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.icon}><MaterialCommunityIcons name="pill" size={24} color="#007a55" /></View>
          <Text style={styles.title}>{t('guest.welcomeTitle', 'Welcome to PharmaTrack')}</Text>
          <Text style={styles.body}>
            {t('guest.dobReason', 'Your date of birth helps us show medicines suitable for you. It stays on this phone.')}
          </Text>

          {Platform.OS === 'android' && (
            <TouchableOpacity style={styles.dateButton} onPress={() => setShowPicker(true)}>
              <MaterialCommunityIcons name="calendar" size={18} color="#007a55" />
              <Text style={styles.dateButtonText}>
                {date ? toIsoDate(date) : t('guest.chooseDob', 'Choose your date of birth')}
              </Text>
            </TouchableOpacity>
          )}
          {showPicker && (
            <DateTimePicker
              value={date || new Date(today.getFullYear() - 25, 0, 1)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={today}
              onChange={(event, selected) => {
                if (Platform.OS === 'android') setShowPicker(false);
                if (event.type === 'set' && selected) setDate(selected);
              }}
            />
          )}

          <View style={styles.row}>
            <TouchableOpacity style={styles.secondary} onPress={skip}>
              <Text style={styles.secondaryText}>{t('guest.notNow', 'Not now')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primary, !date && { opacity: 0.5 }]} onPress={save} disabled={!date}>
              <Text style={styles.primaryText}>{t('guest.continue', 'Continue')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: 'white', borderRadius: 20, padding: 20, gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#e6f4ef', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800', color: '#0F2926' },
  body: { fontSize: 14, color: '#475467', lineHeight: 20 },
  dateButton: {
    flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#D0D5DD',
    borderRadius: 12, padding: 12,
  },
  dateButtonText: { fontSize: 15, color: '#0F2926' },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
  secondary: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: '#F2F4F7' },
  secondaryText: { color: '#344054', fontWeight: '600' },
  primary: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: '#007a55' },
  primaryText: { color: 'white', fontWeight: '700' },
});
