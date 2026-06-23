import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { usePackStore } from '../store/packStore';

export default function RootLayout() {
  const loadPacks = usePackStore((s) => s.loadPacks);

  useEffect(() => {
    loadPacks();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0F0F1A' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="generating" />
        <Stack.Screen
          name="pack/[id]"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="gallery" />
        <Stack.Screen name="keyboard-setup" />
      </Stack>
    </GestureHandlerRootView>
  );
}
