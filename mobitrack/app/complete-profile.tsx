import React, { useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AuthService, CompleteProfileData, HouseholdRole } from '@/src/api/auth/authService';
import { toIsoDate } from '@/src/guest/guestAge';

type Gender = CompleteProfileData['gender'];

/**
 * For accounts created with Google: the details sign-up normally asks for. Needed before the
 * first order (age limits use the date of birth). The server applies the sign-up rules (18+ etc.).
 */
export default function CompleteProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const today = new Date();
  const [dob, setDob] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [phone, setPhone] = useState('+250');
  const [gender, setGender] = useState<Gender | null>(null);
  const [role, setRole] = useState<HouseholdRole | null>(null);
  const [nationalId, setNationalId] = useState('');
  const [saving, setSaving] = useState(false);

  const genders: { value: Gender; label: string }[] = [
    { value: 'Female', label: t('completeProfile.female', 'Female') },
    { value: 'Male', label: t('completeProfile.male', 'Male') },
    { value: 'Other', label: t('completeProfile.other', 'Other') },
  ];
  const roles: { value: HouseholdRole; label: string }[] = [
    { value: 'FAMILY_HEAD', label: t('completeProfile.familyHead', 'Family head') },
    { value: 'SPOUSE', label: t('completeProfile.spouse', 'Spouse') },
    { value: 'OTHER_ADULT', label: t('completeProfile.otherAdult', 'Other adult') },
  ];

  const phoneOk = /^\+[1-9]\d{8,14}$/.test(phone.trim());
  const nidOk = !nationalId.trim() || /^\d{16}$/.test(nationalId.trim());
  const canSave = !!dob && phoneOk && !!gender && !!role && nidOk && !saving;

  const save = async () => {
    if (!canSave || !dob || !gender || !role) return;
    setSaving(true);
    try {
      await AuthService.completeProfile({
        dateOfBirth: toIsoDate(dob),
        phoneNumber: phone.trim(),
        gender,
        householdRole: role,
        ...(nationalId.trim() ? { nationalId: nationalId.trim() } : {}),
      });
      Alert.alert(
        t('completeProfile.savedTitle', 'Profile complete'),
        t('completeProfile.savedBody', 'You can now order medicines.'),
      );
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/home');
    } catch (err: any) {
      Alert.alert(t('completeProfile.failed', 'Could not save your details'), err?.message || '');
    } finally {
      setSaving(false);
    }
  };

  const Chips = <T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) => (
    <View style={styles.chips}>
      {options.map((o) => (
        <TouchableOpacity
          key={o.value}
          style={[styles.chip, value === o.value && styles.chipActive]}
          onPress={() => onChange(o.value)}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === o.value }}
        >
          <Text style={[styles.chipText, value === o.value && styles.chipTextActive]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))} accessibilityLabel={t('common.goBack', 'Go back')}>
          <Ionicons name="arrow-back" size={24} color="#0F2926" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('completeProfile.title', 'Finish your profile')}</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>
            {t('completeProfile.intro', 'Pharmacies need these details before you can order. Your date of birth is used to check which medicines suit you, and can only be changed later by PharmaTrack support.')}
          </Text>

          <Text style={styles.label}>{t('completeProfile.dob', 'Date of birth')}</Text>
          <TouchableOpacity style={styles.input} onPress={() => setShowPicker(true)}>
            <MaterialCommunityIcons name="calendar" size={18} color="#007a55" />
            <Text style={[styles.inputText, !dob && { color: '#98A2B3' }]}>
              {dob ? toIsoDate(dob) : t('completeProfile.chooseDob', 'Choose your date of birth')}
            </Text>
          </TouchableOpacity>
          {showPicker && (
            <DateTimePicker
              value={dob || new Date(today.getFullYear() - 25, 0, 1)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={today}
              onChange={(event, selected) => {
                if (Platform.OS === 'android') setShowPicker(false);
                if (event.type === 'set' && selected) setDob(selected);
              }}
            />
          )}

          <Text style={styles.label}>{t('completeProfile.phone', 'Phone number')}</Text>
          <TextInput
            style={[styles.input, styles.inputText]}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+250788123456"
            placeholderTextColor="#98A2B3"
          />
          {!!phone.trim() && phone.trim() !== '+250' && !phoneOk && (
            <Text style={styles.error}>{t('completeProfile.phoneFormat', 'Use the international format, e.g. +250788123456.')}</Text>
          )}

          <Text style={styles.label}>{t('completeProfile.gender', 'Gender')}</Text>
          <Chips options={genders} value={gender} onChange={setGender} />

          <Text style={styles.label}>{t('completeProfile.householdRole', 'Household role')}</Text>
          <Chips options={roles} value={role} onChange={setRole} />
          <Text style={styles.hint}>{t('completeProfile.roleHint', 'Family heads and spouses can add children and order for them.')}</Text>

          <Text style={styles.label}>{t('completeProfile.nationalId', 'National ID (optional)')}</Text>
          <TextInput
            style={[styles.input, styles.inputText]}
            value={nationalId}
            onChangeText={setNationalId}
            keyboardType="number-pad"
            maxLength={16}
            placeholder="1199880012345678"
            placeholderTextColor="#98A2B3"
          />
          {!nidOk && <Text style={styles.error}>{t('completeProfile.nidFormat', 'The National ID has 16 digits.')}</Text>}

          <TouchableOpacity style={[styles.save, !canSave && { opacity: 0.5 }]} onPress={save} disabled={!canSave}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{t('completeProfile.save', 'Save my details')}</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9F9' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 44 : 12, paddingBottom: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#0F2926' },
  content: { padding: 20, paddingBottom: 48 },
  intro: { fontSize: 14, color: '#475467', lineHeight: 20, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '700', color: '#344054', marginTop: 16, marginBottom: 6 },
  input: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1,
    borderColor: '#D0D5DD', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
  },
  inputText: { fontSize: 15, color: '#101828' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#D0D5DD', backgroundColor: '#fff' },
  chipActive: { borderColor: '#007a55', backgroundColor: '#E6F4EF' },
  chipText: { fontSize: 14, color: '#344054', fontWeight: '600' },
  chipTextActive: { color: '#007a55' },
  hint: { fontSize: 12, color: '#667085', marginTop: 6 },
  error: { fontSize: 12, color: '#D92D20', marginTop: 6 },
  save: { marginTop: 28, backgroundColor: '#007a55', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
