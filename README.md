# EmojiPack 🎭

A React Native (Expo) app that takes your selfie and generates a personalized emoji sticker pack using [VLM Run](https://vlm.run) AI.

## Features

- 📸 **Camera** — Take a selfie using front or back camera with a face-guide overlay
- ✨ **AI Emoji Generation** — VLM Run generates 12 unique cartoon emoji stickers from your photo (Happy, LOL, Love, Cool, Wow, Hmm, Sad, Mad, Wink, Party, Sleepy, Lit)
- 🎨 **Live Progress** — Watch your emoji pack come to life in real-time with an animated progress screen
- 💾 **Save & Share** — Save stickers to your Photos library or share them directly
- 🗂 **My Packs Gallery** — Browse and manage all your created emoji packs
- ⌨️ **Keyboard Setup Guide** — Step-by-step instructions for adding stickers to iMessage, WhatsApp, Gboard, and Samsung Keyboard

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Add your VLM Run API key

Create a `.env` file in the project root (already created — just fill in the key):

```
EXPO_PUBLIC_VLMRUN_API_KEY=your_vlmrun_api_key_here
```

Get your API key at [https://vlm.run](https://vlm.run).

### 3. Start the app

```bash
# For iOS (Mac only)
npx expo start --ios

# For Android
npx expo start --android

# For Expo Go (development)
npx expo start
```

## Project Structure

```
EmojiPack/
├── app/
│   ├── _layout.tsx          # Root layout with Expo Router
│   ├── index.tsx            # 📸 Camera screen
│   ├── generating.tsx       # ✨ Generation progress screen
│   ├── gallery.tsx          # 🗂  My Packs gallery
│   ├── keyboard-setup.tsx   # ⌨️  Keyboard setup guide
│   └── pack/
│       └── [id].tsx         # 🎭 Emoji pack viewer
├── services/
│   └── vlmrun.ts            # VLM Run API service
├── store/
│   └── packStore.ts         # Zustand state management
├── constants/
│   └── expressions.ts       # 12 emoji expressions with prompts
├── types/
│   └── index.ts             # TypeScript types
└── .env                     # API key (not committed)
```

## How It Works

1. User opens the camera and takes a selfie
2. The app creates an emoji pack in the store and navigates to the "Generating" screen
3. In the background, for each of 12 expressions, the app:
   - Converts the photo to base64
   - Calls `POST /v1/image/generate` on the VLM Run API with a cartoon emoji prompt
   - Downloads and saves the generated sticker to local storage
4. The pack viewer shows stickers as they're generated (tap to share/save)
5. Users can save stickers to Photos and follow platform-specific instructions to add them to their keyboard

## VLM Run Integration

The app uses the VLM Run `image/generate` endpoint directly via `fetch`:

```typescript
POST https://api.vlm.run/v1/image/generate
Authorization: Bearer <api_key>

{
  "images": ["data:image/jpeg;base64,..."],
  "model": "vlm-1",
  "domain": "image.generation",
  "config": {
    "prompt": "Transform this person into a cute emoji sticker...",
    "output_format": "png",
    "size": "512x512"
  }
}
```

## Adding to Keyboard

### iOS
- **iMessage**: Go to Messages → Stickers → Add from Photos
- **iOS 17+ Stickers**: Long-press any saved sticker in Photos → "Add Sticker"
- **WhatsApp**: Use a sticker maker app to import and publish

### Android
- **WhatsApp**: Use "Personal Stickers for WA" app from Play Store
- **Gboard / Samsung**: Share directly from the gallery or use the image picker in chats
