import React, { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { usePackStore } from '../store/packStore';
import { EMOJI_EXPRESSIONS } from '../constants/expressions';

const { width } = Dimensions.get('window');
const STICKER_SIZE = (width - 80) / 3;

export default function GeneratingScreen() {
  const { packId } = useLocalSearchParams<{ packId: string }>();
  const packs = usePackStore((s) => s.packs);
  const pack = useMemo(() => packs.find((p) => p.id === packId), [packs, packId]);

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnims = useRef(
    EMOJI_EXPRESSIONS.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1800,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  useEffect(() => {
    if (!pack) return;
    pack.stickers.forEach((sticker, i) => {
      if (sticker.status === 'done') {
        Animated.spring(sparkleAnims[i], {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start();
      }
    });
  }, [pack]);

  // Navigate to pack when all done
  useEffect(() => {
    if (pack?.status === 'done') {
      const timer = setTimeout(() => {
        router.replace({ pathname: '/pack/[id]', params: { id: packId } });
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [pack?.status, packId]);

  const doneCount = pack?.stickers.filter((s) => s.status === 'done').length ?? 0;
  const totalCount = EMOJI_EXPRESSIONS.length;
  const progress = doneCount / totalCount;

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.08, 1],
  });

  return (
    <LinearGradient colors={['#0F0F1A', '#1A1A2E', '#0F0F1A']} style={styles.container}>
      {/* Animated orb */}
      <View style={styles.orbContainer}>
        <Animated.View
          style={[styles.orbOuter, { transform: [{ rotate }] }]}
        >
          <LinearGradient
            colors={['#A855F7', '#EC4899', '#3B82F6', '#A855F7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.orbGradient}
          />
        </Animated.View>
        <Animated.View
          style={[styles.orbInner, { transform: [{ scale: pulseScale }] }]}
        >
          <Text style={styles.orbEmoji}>✨</Text>
        </Animated.View>
      </View>

      {/* Title */}
      <Text style={styles.title}>Creating Your{'\n'}Emoji Pack</Text>
      <Text style={styles.subtitle}>
        VLM Run AI is crafting {totalCount} unique stickers
      </Text>

      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <Animated.View
          style={[
            styles.progressBarFill,
            { width: `${Math.round(progress * 100)}%` },
          ]}
        >
          <LinearGradient
            colors={['#A855F7', '#EC4899']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
      <Text style={styles.progressText}>
        {doneCount} of {totalCount} emojis ready
      </Text>

      {/* Sticker grid preview */}
      <View style={styles.stickerGrid}>
        {EMOJI_EXPRESSIONS.map((expr, i) => {
          const sticker = pack?.stickers.find((s) => s.id === expr.id);
          const isDone = sticker?.status === 'done';
          const isGenerating = sticker?.status === 'generating';

          return (
            <Animated.View
              key={expr.id}
              style={[
                styles.stickerCell,
                {
                  transform: [
                    {
                      scale: sparkleAnims[i].interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.85, 1],
                      }),
                    },
                  ],
                  opacity: sparkleAnims[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.4, 1],
                  }),
                },
              ]}
            >
              <LinearGradient
                colors={
                  isDone
                    ? ['rgba(168,85,247,0.3)', 'rgba(236,72,153,0.3)']
                    : isGenerating
                    ? ['rgba(59,130,246,0.2)', 'rgba(6,182,212,0.2)']
                    : ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.05)']
                }
                style={styles.stickerCellGradient}
              >
                <Text style={styles.stickerEmoji}>{expr.emoji}</Text>
                <Text style={styles.stickerLabel} numberOfLines={1}>
                  {isDone ? '✓' : isGenerating ? '⏳' : expr.label}
                </Text>
              </LinearGradient>
            </Animated.View>
          );
        })}
      </View>

      {/* Skip / View Early button */}
      {doneCount > 0 && (
        <TouchableOpacity
          style={styles.skipButton}
          onPress={() =>
            router.replace({ pathname: '/pack/[id]', params: { id: packId } })
          }
        >
          <Text style={styles.skipButtonText}>
            View {doneCount} Emojis Now →
          </Text>
        </TouchableOpacity>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  orbContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  orbOuter: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
  },
  orbGradient: {
    flex: 1,
  },
  orbInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#0F0F1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbEmoji: {
    fontSize: 40,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -1,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    marginBottom: 32,
  },
  progressBarContainer: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginBottom: 32,
  },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    marginBottom: 24,
  },
  stickerCell: {
    width: STICKER_SIZE,
    height: STICKER_SIZE,
    borderRadius: 16,
    overflow: 'hidden',
  },
  stickerCellGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  stickerEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  stickerLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 20,
    backgroundColor: 'rgba(168,85,247,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.6)',
  },
  skipButtonText: {
    color: '#A855F7',
    fontSize: 15,
    fontWeight: '700',
  },
});
