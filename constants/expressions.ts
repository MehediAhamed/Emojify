import { EmojiExpression } from '../types';

/**
 * 6 selfie-based emoji expressions.
 *
 * [0] natural  — mirrors the emotion already present in the person's face.
 * [1-5]        — five distinct artistic styles applied to the selfie face.
 */
export const EMOJI_EXPRESSIONS: EmojiExpression[] = [
  {
    id: 'natural',
    label: 'You',
    emoji: '🪞',
    prompt:
      'Generate a personalised emoji sticker image of the person in this selfie. First detect the emotion they are expressing, then create the sticker reflecting that exact emotion. Preserve their real skin tone, hair colour, hair style, and facial features — this should look like the actual person. Style: flat cartoon vector art, bold outlines, vibrant colours, sticker shape with white border on transparent background.',
  },
  {
    id: 'anime',
    label: 'Anime',
    emoji: '✨',
    prompt:
      'Transform this selfie into a Japanese anime-style personalised emoji sticker of this exact person. Give them large expressive anime eyes, clean cel-shading, and anime-typical proportions while keeping their real hair colour, skin tone, and facial structure recognisable. Style: anime/manga illustration, bold ink outlines, vivid flat colours, circular sticker on transparent background.',
  },
  {
    id: 'pixel',
    label: 'Pixel',
    emoji: '👾',
    prompt:
      'Transform this selfie into a retro 8-bit pixel-art emoji sticker of this exact person. Use a limited colour palette that still reflects their real skin tone and hair colour. The face should be clearly pixelated and chunky like a classic video-game sprite. Style: pixel art, 32×32 or 64×64 grid aesthetic, circular sticker on transparent background.',
  },
  {
    id: 'cartoon3d',
    label: '3D',
    emoji: '🎬',
    prompt:
      'Transform this selfie into a 3D Pixar/DreamWorks-style animated emoji sticker of this exact person. Give them soft rounded features, subtle subsurface skin shading, and expressive cartoon eyes while preserving their real hair colour, skin tone, and face shape. Style: CGI 3D render, cinematic lighting, circular sticker on transparent background.',
  },
  {
    id: 'comic',
    label: 'Comic',
    emoji: '💥',
    prompt:
      'Transform this selfie into a bold comic-book pop-art emoji sticker of this exact person. Use strong halftone dot patterns, thick black ink outlines, and primary-colour fills while keeping their skin tone and hair colour recognisable. Add a small action-word burst (like "POW!" or "WOW!") in the corner. Style: Marvel/DC comic panel art, circular sticker on transparent background.',
  },
  {
    id: 'watercolor',
    label: 'Paint',
    emoji: '🎨',
    prompt:
      'Transform this selfie into a soft watercolour-illustration emoji sticker of this exact person. Use loose, flowing brushstrokes, gentle colour bleeds, and a dreamy pastel palette that still matches their real skin tone and hair colour. Style: hand-painted watercolour with visible paper texture, circular sticker on transparent background.',
  },
];

export const PACK_COLORS = [
  ['#FF6B6B', '#FF8E53'],
  ['#A855F7', '#EC4899'],
  ['#3B82F6', '#06B6D4'],
  ['#10B981', '#84CC16'],
  ['#F59E0B', '#EF4444'],
  ['#8B5CF6', '#3B82F6'],
];
