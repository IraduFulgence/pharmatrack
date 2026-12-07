import { Stack } from 'expo-router';

// Browsing without an account.
export default function GuestLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
