export interface EmojiSticker {
  id: string;
  expression: string;
  label: string;
  emoji: string;
  imageUri: string | null;
  status: 'pending' | 'generating' | 'done' | 'error';
}

export interface EmojiPack {
  id: string;
  name: string;
  createdAt: number;
  sourcePhotoUri: string;
  stickers: EmojiSticker[];
  status: 'generating' | 'done' | 'error';
}

export interface VlmRunConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface GenerateEmojiOptions {
  sourceImageUri: string;
  expression: EmojiExpression;
}

export interface EmojiExpression {
  id: string;
  label: string;
  emoji: string;
  prompt: string;
}
