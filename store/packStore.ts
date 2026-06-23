import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmojiPack, EmojiSticker } from '../types';
import { EMOJI_EXPRESSIONS } from '../constants/expressions';

interface PackStore {
  packs: EmojiPack[];
  activePack: EmojiPack | null;

  createPack: (sourcePhotoUri: string) => EmojiPack;
  updateStickerStatus: (
    packId: string,
    stickerId: string,
    status: EmojiSticker['status'],
    imageUri?: string
  ) => void;
  finalizePack: (packId: string) => void;
  setActivePack: (pack: EmojiPack | null) => void;
  deletePack: (packId: string) => void;
  loadPacks: () => Promise<void>;
  savePacks: () => Promise<void>;
}

const STORAGE_KEY = '@emojipack_packs';

export const usePackStore = create<PackStore>((set, get) => ({
  packs: [],
  activePack: null,

  createPack: (sourcePhotoUri: string): EmojiPack => {
    const pack: EmojiPack = {
      id: `pack_${Date.now()}`,
      name: `My Pack ${new Date().toLocaleDateString()}`,
      createdAt: Date.now(),
      sourcePhotoUri,
      status: 'generating',
      stickers: EMOJI_EXPRESSIONS.map((expr) => ({
        id: expr.id,
        expression: expr.id,
        label: expr.label,
        emoji: expr.emoji,
        imageUri: null,
        status: 'pending',
      })),
    };

    set((state) => ({ packs: [pack, ...state.packs], activePack: pack }));
    return pack;
  },

  updateStickerStatus: (packId, stickerId, status, imageUri) => {
    set((state) => {
      const packs = state.packs.map((pack) => {
        if (pack.id !== packId) return pack;
        return {
          ...pack,
          stickers: pack.stickers.map((s) =>
            s.id === stickerId
              ? { ...s, status, imageUri: imageUri ?? s.imageUri }
              : s
          ),
        };
      });
      const activePack =
        state.activePack?.id === packId
          ? packs.find((p) => p.id === packId) ?? null
          : state.activePack;
      return { packs, activePack };
    });
  },

  finalizePack: (packId) => {
    set((state) => {
      const packs = state.packs.map((pack) =>
        pack.id === packId ? { ...pack, status: 'done' as const } : pack
      );
      const activePack =
        state.activePack?.id === packId
          ? packs.find((p) => p.id === packId) ?? null
          : state.activePack;
      return { packs, activePack };
    });
    get().savePacks();
  },

  setActivePack: (pack) => set({ activePack: pack }),

  deletePack: (packId) => {
    set((state) => ({
      packs: state.packs.filter((p) => p.id !== packId),
      activePack: state.activePack?.id === packId ? null : state.activePack,
    }));
    get().savePacks();
  },

  loadPacks: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const packs: EmojiPack[] = JSON.parse(raw);
        set({ packs });
      }
    } catch {
      // ignore
    }
  },

  savePacks: async () => {
    try {
      const donePacks = get().packs.filter((p) => p.status === 'done');
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(donePacks));
    } catch {
      // ignore
    }
  },
}));
