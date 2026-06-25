import * as FileSystem from 'expo-file-system/legacy';
import { EmojiExpression } from '../types';

const DEFAULT_BASE_URL = 'https://api.vlm.run/v1';
const DEFAULT_MODEL = 'vlmrun-orion-1:pro';
const FALLBACK_API_KEY = 'sk-zuAieRhJ42MXy919LWZZlV6Y00rp3_';

const API_KEY = process.env.EXPO_PUBLIC_VLMRUN_API_KEY || FALLBACK_API_KEY;
const BASE_URL = process.env.EXPO_PUBLIC_VLMRUN_BASE_URL ?? DEFAULT_BASE_URL;

/**
 * JSON schema for structured emoji generation response.
 * Mirrors the response_format pattern used in the 3dify_Anything project.
 */
const EMOJI_JSON_SCHEMA = {
  type: 'object',
  properties: {
    image: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL of the generated emoji sticker image',
        },
      },
      required: ['url'],
      additionalProperties: false,
    },
    description: {
      type: ['string', 'null'],
      description: 'Brief description of the generated emoji sticker',
    },
  },
  required: ['image', 'description'],
  additionalProperties: false,
};

/**
 * JSON schema for face analysis response.
 */
const FACE_ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    description: {
      type: 'string',
      description:
        'A concise description of the person\'s face: skin tone, hair color/style, and key features.',
    },
  },
  required: ['description'],
  additionalProperties: false,
};

function responseFormat(schema: object) {
  return {
    type: 'json_schema',
    schema,
  };
}

export class VlmRunService {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey ?? API_KEY;
    this.baseUrl = (baseUrl ?? BASE_URL).replace(/\/$/, '');
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  /** Read a local image as a base64 data URI ready for the API. */
  private async toBase64DataUri(localUri: string): Promise<string> {
    if (localUri.startsWith('data:')) return localUri;
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${base64}`;
  }

  /**
   * Generate a single emoji sticker from a selfie using VLM Run agent completions.
   * Uses the same /agent/completions endpoint as the 3dify_Anything project.
   * Returns the local URI of the saved sticker PNG.
   */
  async generateEmojiSticker(
    sourceImageUri: string,
    expression: EmojiExpression,
    outputDir: string
  ): Promise<string> {
    const imageData = await this.toBase64DataUri(sourceImageUri);

    const body = {
      model: DEFAULT_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: expression.prompt,
            },
            {
              type: 'image_url',
              image_url: { url: imageData },
            },
          ],
        },
      ],
      toolsets: ['image-gen'],
      response_format: responseFormat(EMOJI_JSON_SCHEMA),
    };

    const response = await fetch(`${this.baseUrl}/openai/chat/completions`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`VLM Run API error ${response.status}: ${errText}`);
    }

    const data = await response.json();

    // Parse structured JSON response from choices[0].message.content
    const sessionId: string = data?.session_id ?? '';
    const rawContent: string =
      data?.choices?.[0]?.message?.content ?? '';

    const generatedUrl = this.extractImageUrl(rawContent, data);

    if (!generatedUrl) {
      throw new Error(
        `No image URL in VLM Run response. Raw: ${rawContent.slice(0, 300)}`
      );
    }

    return this.saveToLocal(generatedUrl, outputDir, expression.id, sessionId);
  }

  /**
   * Try to extract an image URL or artifact ID from the response content.
   * Handles JSON responses, plain URLs, and prose responses containing img_XXXXXX.
   */
  private extractImageUrl(rawContent: string, data: any): string {
    if (rawContent) {
      try {
        const parsed = JSON.parse(rawContent);
        const url =
          parsed?.image?.url ??
          parsed?.image_url ??
          parsed?.url ??
          null;
        if (url) return url;
      } catch {
        if (rawContent.startsWith('http') || rawContent.startsWith('data:')) {
          return rawContent.trim();
        }
      }
      // Extract artifact ID from prose like "Sticker ID: `img_a7b3c8`"
      const match = /\bimg_[0-9a-f]{6}\b/i.exec(rawContent);
      if (match) return match[0];
    }

    return (
      data?.image?.url ??
      data?.image_url ??
      data?.url ??
      data?.response?.image_url ??
      ''
    );
  }

  /** Download a remote URL, artifact ID, or base64 data URI to a local PNG file. */
  private async saveToLocal(
    generatedUrl: string,
    outputDir: string,
    id: string,
    sessionId?: string
  ): Promise<string> {
    const localPath = `${outputDir}${id}.png`;

    // Artifact ID (img_XXXXXX) — fetch from the artifacts endpoint
    if (/^img_[0-9a-f]{6}$/i.test(generatedUrl) && sessionId) {
      const artUrl = `${this.baseUrl}/artifacts?object_id=${generatedUrl}&session_id=${sessionId}`;
      await FileSystem.downloadAsync(artUrl, localPath, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });
      return localPath;
    }

    if (generatedUrl.startsWith('http')) {
      await FileSystem.downloadAsync(generatedUrl, localPath);
      return localPath;
    }

    if (generatedUrl.startsWith('data:')) {
      const base64Data = generatedUrl.split(',')[1];
      await FileSystem.writeAsStringAsync(localPath, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return localPath;
    }

    return generatedUrl;
  }

  /**
   * Analyze the selfie to extract a face description for richer emoji prompts.
   * Uses VLM Run agent completions with a structured JSON schema response.
   */
  async analyzePhoto(sourceImageUri: string): Promise<string> {
    const imageData = await this.toBase64DataUri(sourceImageUri).catch(() => '');
    if (!imageData) return '';

    const body = {
      model: DEFAULT_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Describe this person\'s face in under 30 words: skin tone, hair color and style, and any distinctive features. This will be used to personalise emoji sticker generation.',
            },
            {
              type: 'image_url',
              image_url: { url: imageData },
            },
          ],
        },
      ],
      toolsets: ['image-gen'],
      response_format: responseFormat(FACE_ANALYSIS_JSON_SCHEMA),
    };

    try {
      const response = await fetch(`${this.baseUrl}/openai/chat/completions`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(body),
      });

      if (!response.ok) return '';
      const data = await response.json();
      const rawContent: string =
        data?.choices?.[0]?.message?.content ?? '';

      if (rawContent) {
        try {
          const parsed = JSON.parse(rawContent);
          return parsed?.description ?? rawContent;
        } catch {
          return rawContent;
        }
      }
      return '';
    } catch {
      return '';
    }
  }
}

export const vlmRunService = new VlmRunService();
