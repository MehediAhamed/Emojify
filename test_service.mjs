/**
 * Tests the VLM Run emoji generation service with m.png for all 6 expressions.
 * Mirrors exactly what the app does in generateEmojiPack().
 */
import fs from 'fs';
import path from 'path';

const API_KEY = 'sk-zuAieRhJ42MXy919LWZZlV6Y00rp3_';
const BASE_URL = 'https://api.vlm.run/v1';
const MODEL = 'vlmrun-orion-1:pro';
const IMAGE_PATH = './m.png';
const OUT_DIR = './test_output/all_emojis';

fs.mkdirSync(OUT_DIR, { recursive: true });

const EXPRESSIONS = [
  {
    id: 'natural',
    label: 'You 🪞',
    prompt: 'Generate a personalised emoji sticker image of the person in this selfie. First detect the emotion they are expressing, then create the sticker reflecting that exact emotion. Preserve their real skin tone, hair colour, hair style, and facial features — this should look like the actual person. Style: flat cartoon vector art, bold outlines, vibrant colours, sticker shape with white border on transparent background.',
  },
  {
    id: 'anime',
    label: 'Anime ✨',
    prompt: 'Transform this selfie into a Japanese anime-style personalised emoji sticker of this exact person. Give them large expressive anime eyes, clean cel-shading, and anime-typical proportions while keeping their real hair colour, skin tone, and facial structure recognisable. Style: anime/manga illustration, bold ink outlines, vivid flat colours, circular sticker on transparent background.',
  },
  {
    id: 'pixel',
    label: 'Pixel 👾',
    prompt: 'Transform this selfie into a retro 8-bit pixel-art emoji sticker of this exact person. Use a limited colour palette that still reflects their real skin tone and hair colour. The face should be clearly pixelated and chunky like a classic video-game sprite. Style: pixel art, 32x32 or 64x64 grid aesthetic, circular sticker on transparent background.',
  },
  {
    id: 'cartoon3d',
    label: '3D 🎬',
    prompt: 'Transform this selfie into a 3D Pixar/DreamWorks-style animated emoji sticker of this exact person. Give them soft rounded features, subtle subsurface skin shading, and expressive cartoon eyes while preserving their real hair colour, skin tone, and face shape. Style: CGI 3D render, cinematic lighting, circular sticker on transparent background.',
  },
  {
    id: 'comic',
    label: 'Comic 💥',
    prompt: 'Transform this selfie into a bold comic-book pop-art emoji sticker of this exact person. Use strong halftone dot patterns, thick black ink outlines, and primary-colour fills while keeping their skin tone and hair colour recognisable. Style: Marvel/DC comic panel art, circular sticker on transparent background.',
  },
  {
    id: 'watercolor',
    label: 'Paint 🎨',
    prompt: 'Transform this selfie into a soft watercolour-illustration emoji sticker of this exact person. Use loose, flowing brushstrokes, gentle colour bleeds, and a dreamy pastel palette that still matches their real skin tone and hair colour. Style: hand-painted watercolour with visible paper texture, circular sticker on transparent background.',
  },
];

const EMOJI_JSON_SCHEMA = {
  type: 'object',
  properties: {
    image: {
      type: 'object',
      properties: { url: { type: 'string' } },
      required: ['url'],
      additionalProperties: false,
    },
    description: { type: ['string', 'null'] },
  },
  required: ['image', 'description'],
  additionalProperties: false,
};

function headers() {
  return { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' };
}

function toBase64(filePath) {
  const buf = fs.readFileSync(filePath);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

const ARTIFACT_ID_RE = /\bimg_[0-9a-f]{6}\b/i;

function extractImageUrl(rawContent, data) {
  if (rawContent) {
    try {
      const p = JSON.parse(rawContent);
      const u = p?.image?.url ?? p?.image_url ?? p?.url ?? null;
      if (u) return u;
    } catch {
      // plain URL or plain text
      if (rawContent.startsWith('http') || rawContent.startsWith('data:')) return rawContent.trim();
    }
    // Extract artifact ID from prose response like "Sticker ID: `img_a7b3c8`"
    const m = ARTIFACT_ID_RE.exec(rawContent);
    if (m) return m[0];
  }
  return data?.image?.url ?? data?.image_url ?? data?.url ?? '';
}

async function saveArtifact(urlOrId, id, sessionId) {
  const localPath = path.join(OUT_DIR, `${id}.jpg`);
  // Remote URL → download directly
  if (urlOrId.startsWith('http')) {
    const res = await fetch(urlOrId);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(localPath, buf);
    return localPath;
  }
  // base64 data URI → decode and save
  if (urlOrId.startsWith('data:')) {
    const b64 = urlOrId.split(',')[1];
    fs.writeFileSync(localPath, Buffer.from(b64, 'base64'));
    return localPath;
  }
  // Artifact ID (img_XXXXXX) → fetch from artifacts endpoint
  if (/^img_[0-9a-f]{6}$/i.test(urlOrId) && sessionId) {
    const artUrl = `${BASE_URL}/artifacts?object_id=${urlOrId}&session_id=${sessionId}`;
    const res = await fetch(artUrl, { headers: headers() });
    if (!res.ok) throw new Error(`Artifact download failed ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(localPath, buf);
    return localPath;
  }
  return urlOrId;
}

async function generateSticker(expression, imageData) {
  const body = {
    model: MODEL,
    messages: [{ role: 'user', content: [
      { type: 'text', text: expression.prompt },
      { type: 'image_url', image_url: { url: imageData } },
    ]}],
    toolsets: ['image-gen'],
    response_format: { type: 'json_schema', schema: EMOJI_JSON_SCHEMA },
  };

  const res = await fetch(`${BASE_URL}/openai/chat/completions`, {
    method: 'POST', headers: headers(), body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`HTTP ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  const sessionId = data?.session_id ?? '';
  const rawContent = data?.choices?.[0]?.message?.content ?? '';
  const url = extractImageUrl(rawContent, data);
  if (!url) throw new Error(`No image URL. Content: ${rawContent.slice(0, 200)}`);
  return { url, sessionId };
}

// ── Main ──────────────────────────────────────────────────────────────────────
const results = [];
const imageData = toBase64(IMAGE_PATH);
console.log(`\n${'─'.repeat(60)}`);
console.log(' EmojiPack — Full Service Test (6 emojis)');
console.log(`${'─'.repeat(60)}\n`);

for (const expr of EXPRESSIONS) {
  const start = Date.now();
  process.stdout.write(`[${expr.label}] Generating...`);
  try {
    const { url, sessionId } = await generateSticker(expr, imageData);
    const savedPath = await saveArtifact(url, expr.id, sessionId);
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    const size = fs.existsSync(savedPath) ? `${(fs.statSync(savedPath).size / 1024).toFixed(1)} KB` : 'URL only';
    console.log(` ✅  ${elapsed}s  →  ${path.basename(savedPath)}  (${size})`);
    results.push({ id: expr.id, label: expr.label, status: 'pass', elapsed, size, savedPath });
  } catch (err) {
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    console.log(` ❌  ${elapsed}s  →  ${err.message.slice(0, 80)}`);
    results.push({ id: expr.id, label: expr.label, status: 'fail', elapsed, error: err.message });
  }
}

// ── Summary ───────────────────────────────────────────────────────────────────
const passed = results.filter(r => r.status === 'pass').length;
const failed = results.filter(r => r.status === 'fail').length;
console.log(`\n${'─'.repeat(60)}`);
console.log(` Result: ${passed}/6 passed  |  ${failed} failed`);
console.log(`${'─'.repeat(60)}`);
results.forEach(r => {
  const icon = r.status === 'pass' ? '✅' : '❌';
  const detail = r.status === 'pass' ? `${r.elapsed}s  ${r.size}` : r.error?.slice(0, 60);
  console.log(` ${icon}  ${r.label.padEnd(14)} ${detail}`);
});
console.log(`\nArtifacts saved to: ${path.resolve(OUT_DIR)}\n`);
