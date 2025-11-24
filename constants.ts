
import { Assistant } from "./types";

export const DEFAULT_API_KEY = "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";
export const DEFAULT_MODEL = "google/gemini-2.5-flash-image";
export const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
export const APP_NAME = "Gemini OpenRouter Artist";

export const DEFAULT_ASSISTANTS: Assistant[] = [
  {
    id: 'default-1',
    name: 'Gemini Artist',
    model: 'google/gemini-2.5-flash-image',
    systemPrompt: 'You are a helpful creative assistant capable of generating images and text. When asked to draw, you generate images.',
    historyLimit: 10
  },
  {
    id: 'default-2',
    name: 'Code Expert',
    model: 'google/gemini-2.5-flash-image', // Can be changed by user
    systemPrompt: 'You are an expert software engineer. Provide clean, efficient, and well-commented code.',
    historyLimit: 5
  }
];

export const BATCH_TEMPLATE = `[
  {
    "id": 1,
    "description": "Draw a futuristic city with neon lights",
    "attachment": ""
  },
  {
    "id": 2,
    "description": "Analyze this image and describe the style",
    "attachment": "C:/path/to/image.png"
  }
]`;
