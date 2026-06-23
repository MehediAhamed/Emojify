import * as FileSystem from 'expo-file-system/legacy';
import { EmojiExpression } from '../types';

const VLMRUN_BASE_URL = 'https://api.vlm.run/v1';
const VLMRUN_AGENT_URL = 'https://agent.vlm.run/v1';

// Get API key from environment — users should set this via a .env or config
const API_KEY = process.env.EXPO_PUBLIC_VLMRUN_API_KEY ?? '';

export class VlmRunService {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey ?? API_KEY;
    this.baseUrl = baseUrl ?? VLMRUN_BASE_URL;
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  /** Upload a local image file and return the file ID or URL for use in generation */
  async uploadImage(localUri: string): Promise<string> {
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${base64}`;
  }

  /**
   * Generate a single emoji sticker from a source photo using VLM Run image generation.
   * Returns the URL/URI of the generated emoji image.
   */
  async generateEmojiSticker(
    sourceImageUri: string,
    expression: EmojiExpression,
    outputDir: string
  ): Promise<string> {
    // Convert local file to base64 data URI
    const imageData = sourceImageUri.startsWith('data:')
      ? sourceImageUri
      : await this.uploadImage(sourceImageUri);

    const body = {
      images: [imageData],
      model: 'vlm-1',
      domain: 'image.generation',
      config: {
        prompt: expression.prompt,
        output_format: 'png',
        size: '512x512',
      },
    };

    const response = await fetch(`${this.baseUrl}/image/generate`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`VLM Run API error ${response.status}: ${errText}`);
    }

    const data = await response.json();

    // The API returns the generated image URL or base64
    const generatedUrl: string =
      data?.response?.image_url ??
      data?.image_url ??
      data?.url ??
      data?.response ??
      '';

    if (!generatedUrl) {
      throw new Error('No image returned from VLM Run API');
    }

    // If it's a remote URL, download it to local storage
    if (generatedUrl.startsWith('http')) {
      const localPath = `${outputDir}${expression.id}.png`;
      await FileSystem.downloadAsync(generatedUrl, localPath);
      return localPath;
    }

    // If it's base64 data URI, save it as a file
    if (generatedUrl.startsWith('data:')) {
      const base64Data = generatedUrl.split(',')[1];
      const localPath = `${outputDir}${expression.id}.png`;
      await FileSystem.writeAsStringAsync(localPath, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return localPath;
    }

    return generatedUrl;
  }

  /**
   * Analyze the source photo to extract a face description for better emoji generation.
   * Returns a text description of the person's appearance.
   */
  async analyzePhoto(sourceImageUri: string): Promise<string> {
    const imageData = sourceImageUri.startsWith('data:')
      ? sourceImageUri
      : await this.uploadImage(sourceImageUri);

    const body = {
      images: [imageData],
      model: 'vlm-1',
      domain: 'image.analysis',
      config: {
        prompt:
          'Describe this person\'s face briefly: hair color and style, skin tone, distinctive features. Keep it under 30 words for use in emoji generation.',
        jsonSchema: {
          type: 'object',
          properties: {
            description: { type: 'string' },
          },
        },
      },
    };

    try {
      const response = await fetch(`${this.baseUrl}/image/generate`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(body),
      });

      if (!response.ok) return '';
      const data = await response.json();
      return (
        data?.response?.description ??
        data?.response ??
        ''
      );
    } catch {
      return '';
    }
  }
}

export const vlmRunService = new VlmRunService();
