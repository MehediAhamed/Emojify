import React, { useMemo, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  Alert,
  Share,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { usePackStore } from '../../store/packStore';
import { EmojiSticker } from '../../types';

// expo-media-library is native-only; import lazily so web doesn't crash
const MediaLibrary =
  Platform.OS !== 'web'
    ? // eslint-disable-next-line @typescript-eslint/no-var-requires
      (require('expo-media-library') as typeof import('expo-media-library'))
    : null;

function useMediaPermissions() {
  // On web we can't call native hooks, so we return a stub
  if (Platform.OS === 'web') {
    return [null, async () => ({ granted: false, expires: 'never' as const, canAskAgain: false, status: 'denied' as const })] as const;
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return MediaLibrary!.usePermissions();
}

const { width } = Dimensions.get('window');
const COLS = 3;
const STICKER_SIZE = (width - 48 - (COLS - 1) * 12) / COLS;

export default function PackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const packs = usePackStore((s) => s.packs);
  const pack = useMemo(() => packs.find((p) => p.id === id), [packs, id]);
  const [mediaPermission, requestMediaPermission] = useMediaPermissions();
  const [savingAll, setSavingAll] = useState(false);

  const doneStickers = useMemo(
    () => pack?.stickers.filter((s) => s.status === 'done' && s.imageUri) ?? [],
    [pack]
  );

  const handleSaveSticker = useCallback(
    async (sticker: EmojiSticker) => {
      if (!sticker.imageUri) return;

      if (Platform.OS === 'web') {
        Alert.alert('Web not supported', 'Open the app on your phone to save stickers.');
        return;
      }

      if (!mediaPermission?.granted) {
        const result = await requestMediaPermission();
        if (!result.granted) {
          Alert.alert(
            'Permission Required',
            'Please allow photo library access to save stickers.'
          );
          return;
        }
      }

      try {
        await MediaLibrary!.Asset.create(sticker.imageUri);
        Alert.alert('Saved!', `${sticker.label} sticker saved to your photos.`);
      } catch (err) {
        Alert.alert('Error', `Could not save sticker: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [mediaPermission, requestMediaPermission]
  );

  const handleShareSticker = useCallback(async (sticker: EmojiSticker) => {
    if (!sticker.imageUri) return;

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(sticker.imageUri, {
        mimeType: 'image/png',
        dialogTitle: `Share your ${sticker.label} emoji`,
      });
    } else {
      Alert.alert('Sharing not available on this device.');
    }
  }, []);

  const handleSaveAll = useCallback(async () => {
    if (doneStickers.length === 0) return;

    if (Platform.OS === 'web') {
      Alert.alert('Web not supported', 'Open the app on your phone to save stickers to Photos.');
      return;
    }

    setSavingAll(true);

    if (!mediaPermission?.granted) {
      const result = await requestMediaPermission();
      if (!result.granted) {
        Alert.alert('Permission Required', 'Allow photo library access to save.');
        setSavingAll(false);
        return;
      }
    }

    let saved = 0;
    for (const sticker of doneStickers) {
      if (sticker.imageUri) {
        try {
          await MediaLibrary!.Asset.create(sticker.imageUri);
          saved++;
        } catch {
          // continue
        }
      }
    }

    setSavingAll(false);
    Alert.alert('Pack Saved!', `${saved} emoji stickers saved to your Photos.`);
  }, [doneStickers, mediaPermission, requestMediaPermission]);

  const handleAddToKeyboard = useCallback(() => {
    router.push('/keyboard-setup');
  }, []);

  if (!pack) {
    return (
      <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
        <Text style={styles.errorText}>Pack not found.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>← Go Back</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.packTitle}>Your Emoji Pack</Text>
            <Text style={styles.packSubtitle}>
              {doneStickers.length} of {pack.stickers.length} stickers ready
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/gallery')}
            style={styles.galleryButton}
          >
            <Text style={styles.galleryIcon}>🗂</Text>
          </TouchableOpacity>
        </View>

        {/* Source photo & pack info */}
        <View style={styles.packInfo}>
          <Image
            source={{ uri: pack.sourcePhotoUri }}
            style={styles.sourcePhoto}
          />
          <View style={styles.packMeta}>
            <Text style={styles.packName}>{pack.name}</Text>
            <Text style={styles.packDate}>
              {new Date(pack.createdAt).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </Text>
            {pack.status === 'generating' && (
              <View style={styles.generatingBadge}>
                <Text style={styles.generatingBadgeText}>⏳ Generating…</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleSaveAll}
            disabled={savingAll || doneStickers.length === 0}
          >
            <LinearGradient
              colors={['#A855F7', '#EC4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionButtonGradient}
            >
              <Text style={styles.actionButtonIcon}>💾</Text>
              <Text style={styles.actionButtonText}>
                {savingAll ? 'Saving…' : 'Save All'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleAddToKeyboard}
          >
            <LinearGradient
              colors={['#3B82F6', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionButtonGradient}
            >
              <Text style={styles.actionButtonIcon}>⌨️</Text>
              <Text style={styles.actionButtonText}>Add to Keyboard</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Sticker grid */}
        <Text style={styles.sectionTitle}>Your Stickers</Text>
        <View style={styles.stickerGrid}>
          {pack.stickers.map((sticker) => (
            <StickerCard
              key={sticker.id}
              sticker={sticker}
              onSave={handleSaveSticker}
              onShare={handleShareSticker}
            />
          ))}
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 How to use your stickers</Text>
          <Text style={styles.tipItem}>
            • Tap a sticker to share or save it
          </Text>
          <Text style={styles.tipItem}>
            • Save all stickers to your Photos library
          </Text>
          <Text style={styles.tipItem}>
            • Use "Add to Keyboard" to set up a sticker keyboard
          </Text>
          <Text style={styles.tipItem}>
            • On iOS, long-press any saved sticker in Messages to use it
          </Text>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

function StickerCard({
  sticker,
  onSave,
  onShare,
}: {
  sticker: EmojiSticker;
  onSave: (s: EmojiSticker) => void;
  onShare: (s: EmojiSticker) => void;
}) {
  const [showActions, setShowActions] = useState(false);

  if (sticker.status === 'pending' || sticker.status === 'generating') {
    return (
      <View style={styles.stickerCard}>
        <LinearGradient
          colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
          style={styles.stickerCardInner}
        >
          <Text style={styles.stickerCardEmoji}>{sticker.emoji}</Text>
          <Text style={styles.stickerCardStatus}>
            {sticker.status === 'generating' ? '⏳' : '⋯'}
          </Text>
          <Text style={styles.stickerCardLabel}>{sticker.label}</Text>
        </LinearGradient>
      </View>
    );
  }

  if (sticker.status === 'error' || !sticker.imageUri) {
    return (
      <View style={styles.stickerCard}>
        <LinearGradient
          colors={['rgba(239,68,68,0.1)', 'rgba(239,68,68,0.05)']}
          style={styles.stickerCardInner}
        >
          <Text style={styles.stickerCardEmoji}>{sticker.emoji}</Text>
          <Text style={styles.stickerCardStatus}>❌</Text>
          <Text style={styles.stickerCardLabel}>{sticker.label}</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.stickerCard}
      onPress={() => setShowActions(!showActions)}
      activeOpacity={0.85}
    >
      <View style={styles.stickerCardInner}>
        <Image
          source={{ uri: sticker.imageUri }}
          style={styles.stickerImage}
          resizeMode="contain"
        />
        <Text style={styles.stickerCardLabel}>{sticker.label}</Text>

        {showActions && (
          <View style={styles.stickerActions}>
            <TouchableOpacity
              style={styles.stickerActionBtn}
              onPress={() => onSave(sticker)}
            >
              <Text style={styles.stickerActionBtnText}>💾</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.stickerActionBtn}
              onPress={() => onShare(sticker)}
            >
              <Text style={styles.stickerActionBtnText}>📤</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  packTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  packSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  galleryButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryIcon: {
    fontSize: 20,
  },
  packInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sourcePhoto: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#A855F7',
  },
  packMeta: {
    flex: 1,
    marginLeft: 16,
  },
  packName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  packDate: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
  },
  generatingBadge: {
    marginTop: 6,
    backgroundColor: 'rgba(59,130,246,0.2)',
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
  },
  generatingBadgeText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 28,
  },
  actionButton: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  actionButtonIcon: {
    fontSize: 18,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 28,
  },
  stickerCard: {
    width: STICKER_SIZE,
    height: STICKER_SIZE + 28,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  stickerCardInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    position: 'relative',
  },
  stickerImage: {
    width: STICKER_SIZE - 20,
    height: STICKER_SIZE - 40,
    borderRadius: 12,
  },
  stickerCardEmoji: {
    fontSize: 36,
    marginBottom: 4,
  },
  stickerCardStatus: {
    fontSize: 18,
    marginBottom: 2,
  },
  stickerCardLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  stickerActions: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  stickerActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerActionBtnText: {
    fontSize: 22,
  },
  tipsCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(168,85,247,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.2)',
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  tipItem: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    lineHeight: 22,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  backLink: {
    color: '#A855F7',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
});
