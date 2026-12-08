import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Modal, Platform, StyleProp, StyleSheet, Text, TextInput, TextStyle,
  TouchableOpacity, View, ViewStyle,
} from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { AuthService, LoginResponse } from '@/src/api/auth/authService';

// Closes the Google sign-in browser tab when it redirects back to the app.
WebBrowser.maybeCompleteAuthSession();

/** OAuth client IDs from the Google Cloud console (see GOOGLE-SIGN-IN.md). */
const CLIENT_IDS = {
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
};

/** The client ID this platform needs; without it the button is shown disabled. */
const platformClientId =
  Platform.OS === 'android' ? CLIENT_IDS.androidClientId
    : Platform.OS === 'ios' ? CLIENT_IDS.iosClientId
      : CLIENT_IDS.webClientId;

type User = LoginResponse['data']['user'];

interface Props {
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  /** Called once the patient is signed in (session already saved). */
  onSignedIn: (user: User) => void;
}

/**
 * "Google" button for patients. New Google users get an account straight away (date of birth
 * etc. are asked before the first order); if the email already has a PharmaTrack account, its
 * password is asked once to connect Google.
 */
export default function GoogleSignInButton(props: Props) {
  const { t } = useTranslation();
  if (!platformClientId) {
    return (
      <TouchableOpacity
        style={[props.style, { opacity: 0.5 }]}
        onPress={() => Alert.alert(
          t('auth.google.unavailableTitle', 'Google sign-in'),
          t('auth.google.unavailableBody', 'Google sign-in is not available in this version of the app yet. Use your phone number or email instead.'),
        )}
        accessibilityRole="button"
      >
        <AntDesign name="google" size={20} color="#DB4437" style={{ marginRight: 8 }} />
        <Text style={props.textStyle}>Google</Text>
      </TouchableOpacity>
    );
  }
  // The Google hook needs this platform's client ID, so it lives in its own component.
  return <ConfiguredGoogleButton {...props} />;
}

function ConfiguredGoogleButton({ style, textStyle, onSignedIn }: Props) {
  const { t } = useTranslation();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(CLIENT_IDS);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ linkToken: string; email: string } | null>(null);
  const [password, setPassword] = useState('');

  const failed = (message?: string) =>
    Alert.alert(t('auth.google.failedTitle', 'Google sign-in'), message || t('auth.google.failed', 'Google sign-in failed. Please try again.'));

  useEffect(() => {
    if (!response) return;
    if (response.type === 'error') {
      failed(response.error?.message);
      return;
    }
    if (response.type !== 'success') return; // cancelled or dismissed
    const idToken = response.params?.id_token || response.authentication?.idToken;
    if (!idToken) {
      failed();
      return;
    }
    (async () => {
      setBusy(true);
      try {
        const res = await AuthService.googleSignIn(idToken);
        if (res.data?.linkRequired && res.data.linkToken) {
          setLink({ linkToken: res.data.linkToken, email: res.data.email || '' });
          return;
        }
        onSignedIn(res.data.user);
      } catch (err: any) {
        failed(err?.message);
      } finally {
        setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const connect = async () => {
    if (!link || !password) return;
    setBusy(true);
    try {
      const res = await AuthService.googleLink(link.linkToken, password);
      setLink(null);
      setPassword('');
      onSignedIn(res.data.user);
    } catch (err: any) {
      Alert.alert(t('auth.google.linkFailedTitle', 'Could not connect Google'), err?.message || '');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={style}
        disabled={!request || busy}
        onPress={() => promptAsync()}
        accessibilityRole="button"
        accessibilityLabel={t('auth.google.continue', 'Continue with Google')}
      >
        {busy && !link
          ? <ActivityIndicator size="small" color="#DB4437" style={{ marginRight: 8 }} />
          : <AntDesign name="google" size={20} color="#DB4437" style={{ marginRight: 8 }} />}
        <Text style={textStyle}>Google</Text>
      </TouchableOpacity>

      <Modal visible={!!link} transparent animationType="fade" onRequestClose={() => setLink(null)}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <Text style={styles.title}>{t('auth.google.linkTitle', 'Connect Google to your account')}</Text>
            <Text style={styles.body}>
              {t('auth.google.linkBody', '{{email}} already has a PharmaTrack account. Enter its password once; after that you can sign in with Google.', { email: link?.email })}
            </Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.google.passwordPlaceholder', 'Your PharmaTrack password')}
              placeholderTextColor="#98A2B3"
              secureTextEntry
              autoFocus
              autoCapitalize="none"
              onSubmitEditing={connect}
            />
            <View style={styles.row}>
              <TouchableOpacity style={styles.secondary} onPress={() => { setLink(null); setPassword(''); }}>
                <Text style={styles.secondaryText}>{t('common.cancel', 'Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primary, (!password || busy) && { opacity: 0.6 }]} onPress={connect} disabled={!password || busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{t('auth.google.connect', 'Connect and sign in')}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: '800', color: '#0F2926' },
  body: { fontSize: 14, color: '#475467', lineHeight: 20 },
  input: {
    borderWidth: 1, borderColor: '#D0D5DD', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
    fontSize: 15, color: '#101828',
  },
  row: { flexDirection: 'row', gap: 10 },
  secondary: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  secondaryText: { color: '#475467', fontWeight: '600' },
  primary: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', backgroundColor: '#007a55' },
  primaryText: { color: '#fff', fontWeight: '700' },
});
