import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { usePackStore } from '../store/packStore';
import { EmojiPack } from '../types';
import { PACK_COLORS } from '../constants/expressions';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 12) / 2;

export default function GalleryScreen() {
  const packs = usePackStore((s) => s.packs);
  const deletePack = usePackStore((s) => s.deletePack);

  const handleDeletePack = useCallback(
    (pack: EmojiPack) => {
      Alert.alert(
        'Delete Pack',
        `Are you sure you want to delete "${pack.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deletePack(pack.id),
          },
        ]
      );
    },
    [deletePack]
  );

  const handleOpenPack = useCallback((pack: EmojiPack) => {
    router.push({ pathname: '/pack/[id]', params: { id: pack.id } });
  }, []);

  return (
    <LinearGradient colors={['#0F0F1A', '#1A1A2E']} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Emoji Packs</Text>
        <TouchableOpacity
          style={styles.newButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.newButtonText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {packs.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🎭</Text>
          <Text style={styles.emptyTitle}>No Emoji Packs Yet</Text>
          <Text style={styles.emptySubtitle}>
            Take a selfie to create your first personalized emoji pack with VLM
            Run AI.
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.replace('/')}
          >
            <LinearGradient
              colors={['#A855F7', '#EC4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.createButtonGradient}
            >
              <Text style={styles.createButtonText}>📸 Take a Selfie</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.countLabel}>
            {packs.length} pack{packs.length !== 1 ? 's' : ''}
          </Text>

          <View style={styles.grid}>
            {packs.map((pack, index) => (
              <PackCard
                key={pack.id}
                pack={pack}
                colorIndex={index % PACK_COLORS.length}
                onOpen={() => handleOpenPack(pack)}
                onDelete={() => handleDeletePack(pack)}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </LinearGradient>
  );
}

function PackCard({
  pack,
  colorIndex,
  onOpen,
  onDelete,
}: {
  pack: EmojiPack;
  colorIndex: number;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const colors = PACK_COLORS[colorIndex] as [string, string];
  const doneCount = pack.stickers.filter((s) => s.status === 'done').length;
  const previewStickers = pack.stickers
    .filter((s) => s.status === 'done' && s.imageUri)
    .slice(0, 4);

  return (
    <TouchableOpacity style={styles.card} onPress={onOpen} activeOpacity={0.85}>
      <LinearGradient
        colors={[`${colors[0]}30`, `${colors[1]}20`]}
        style={styles.cardGradient}
      >
        {/* Source photo */}
        <Image
          source={{ uri: pack.sourcePhotoUri }}
          style={[styles.cardPhoto, { borderColor: colors[0] }]}
        />

        {/* Status badge */}
        {pack.status === 'generating' && (
          <View style={[styles.statusBadge, { backgroundColor: '#1D4ED8' }]}>
            <Text style={styles.statusBadgeText}>⏳ Making</Text>
          </View>
        )}
        {pack.status === 'error' && (
          <View style={[styles.statusBadge, { backgroundColor: '#991B1B' }]}>
            <Text style={styles.statusBadgeText}>❌ Error</Text>
          </View>
        )}

        {/* Sticker preview grid */}
        <View style={styles.previewGrid}>
          {previewStickers.map((s) => (
            <Image
              key={s.id}
              source={{ uri: s.imageUri! }}
              style={styles.previewSticker}
            />
          ))}
          {previewStickers.length === 0 &&
            pack.stickers.slice(0, 4).map((s) => (
              <View key={s.id} style={styles.previewPlaceholder}>
                <Text style={styles.previewEmoji}>{s.emoji}</Text>
              </View>
            ))}
        </View>

        {/* Info */}
        <Text style={styles.cardName} numberOfLines={1}>
          {pack.name}
        </Text>
        <Text style={styles.cardMeta}>
          {doneCount}/{pack.stickers.length} stickers ·{' '}
          {new Date(pack.createdAt).toLocaleDateString()}
        </Text>

        {/* Delete */}
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={onDelete}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          <Text style={styles.deleteIcon}>🗑</Text>
        </TouchableOpacity>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  newButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(168,85,247,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.5)',
  },
  newButtonText: {
    color: '#A855F7',
    fontSize: 14,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  countLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    marginBottom: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 20,
    overflow: 'hidden',
  },
  cardGradient: {
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    position: 'relative',
  },
  cardPhoto: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    marginBottom: 12,
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  previewSticker: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  previewPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmoji: {
    fontSize: 20,
  },
  cardName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardMeta: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
  },
  deleteButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
  },
  deleteIcon: {
    fontSize: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  createButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  createButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 40,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});
