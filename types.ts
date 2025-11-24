
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  // Optional local image attachment for user messages
  images?: string[]; 
}

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'request' | 'response' | 'error' | 'info';
  summary: string;
  details: any;
}

export interface Assistant {
  id: string;
  name: string;
  model: string;
  systemPrompt: string;
  historyLimit: number; // Number of rounds (pair of user/ai) to keep in context
}

export interface AppConfig {
  apiKey: string;
  imageSavePath: string; // Local path for display/reference
  assistants: Assistant[];
}

export interface BatchTask {
  id: string | number;
  description: string;
  attachment?: string; // Path or Base64
}

export interface OpenRouterResponse {
  id: string;
  choices: {
    message: {
      role: string;
      content: string | null;
      // OpenRouter/Gemini specific image field
      images?: {
        type: 'image_url';
        image_url: {
          url: string;
        };
        index?: number;
      }[];
    };
    finish_reason: string;
  }[];
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
