import './global.css';

import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import { format } from '@/lib/money';

/** A soft colored orb behind the glass — gives Liquid Glass something to refract. */
function Orb({ color, size, style }: { color: string; size: number; style: ViewStyle }) {
  return (
    <View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.55 },
        style,
      ]}
    />
  );
}

/** A rounded Liquid Glass surface (falls back to a translucent panel pre-iOS 26). */
function GlassCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const supported = isLiquidGlassAvailable();
  return (
    <View style={[{ borderRadius: 28, overflow: 'hidden' }, style]}>
      {supported ? (
        <GlassView glassEffectStyle="regular" style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(28,36,46,0.55)' }]} />
      )}
      <View style={{ padding: 22 }}>{children}</View>
    </View>
  );
}

function Home() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-bg">
      <Orb color="#10B981" size={260} style={{ top: -40, left: -50 }} />
      <Orb color="#7C5CFF" size={220} style={{ top: 160, right: -70 }} />
      <Orb color="#14B8A6" size={200} style={{ bottom: 90, left: -30 }} />

      <View style={{ paddingTop: insets.top + 28, paddingHorizontal: 20, flex: 1 }}>
        <Text className="text-muted text-base">Good evening,</Text>
        <Text className="text-text text-4xl font-bold mb-8">Arup</Text>

        <GlassCard>
          <Text className="text-muted text-xs uppercase tracking-widest">Net worth</Text>
          <Text className="text-text text-5xl font-bold mt-2">{format(126543400)}</Text>
          <View style={{ flexDirection: 'row', marginTop: 18, gap: 28 }}>
            <View>
              <Text className="text-income text-xs uppercase tracking-wide">Income</Text>
              <Text className="text-text text-lg font-semibold mt-1">{format(8500000)}</Text>
            </View>
            <View>
              <Text className="text-expense text-xs uppercase tracking-wide">Spent</Text>
              <Text className="text-text text-lg font-semibold mt-1">{format(3242000)}</Text>
            </View>
          </View>
        </GlassCard>

        <Text className="text-subtle text-xs mt-6">
          Arth · offline · Liquid Glass {isLiquidGlassAvailable() ? '✓ native' : '(fallback)'}
        </Text>
      </View>

      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Home />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
