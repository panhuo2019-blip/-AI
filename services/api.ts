
import { OpenRouterResponse, Message, LogEntry } from '../types';
import { OPENROUTER_API_URL } from '../constants';

export const generateId = () => Math.random().toString(36).substring(2, 15);

// Helper to truncate long strings (like base64 images) in logs
const sanitizeLogData = (data: any): any => {
  if (data === null || data === undefined) return data;
  
  if (typeof data === 'string') {
    // Check if string is base64 image data or just very long
    if (data.startsWith('data:image') || data.length > 500) {
      return `${data.substring(0, 50)}... [TRUNCATED content length: ${data.length} chars] ...${data.substring(data.length - 20)}`;
    }
    return data;
  }
  
  if (Array.isArray(data)) {
    return data.map(sanitizeLogData);
  }
  
  if (typeof data === 'object') {
    const sanitized: any = {};
    for (const key in data) {
      // Perform shallow copy and sanitization
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        sanitized[key] = sanitizeLogData(data[key]);
      }
    }
    return sanitized;
  }
  
  return data;
};

export const sendMessageToOpenRouter = async (
  messages: Message[],
  apiKey: string,
  model: string,
  systemPrompt: string,
  addLog: (log: LogEntry) => void
): Promise<string> => {
  const requestId = generateId();
  
  // Prepare messages array with System Prompt at the start
  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((msg) => {
      // Construct content. If there are images, we need to send array structure (if supported) 
      // or markdown for LLMs that accept it.
      // For OpenRouter standard chat/completions, mixed content is often:
      // content: [{type: "text", text: "..." }, {type: "image_url", image_url: {url: "..."}}]
      
      if (msg.images && msg.images.length > 0) {
        const parts: any[] = [{ type: 'text', text: msg.content }];
        msg.images.forEach(img => {
          parts.push({
            type: 'image_url',
            image_url: { url: img }
          });
        });
        return { role: msg.role, content: parts };
      }
      
      return { role: msg.role, content: msg.content };
    })
  ];

  // Prepare payload
  const payload = {
    model: model,
    messages: apiMessages,
    stream: false, 
  };

  // Log Request (Sanitized)
  addLog({
    id: `req-${requestId}`,
    timestamp: new Date().toISOString(),
    type: 'request',
    summary: `POST ${model}`,
    details: {
      url: OPENROUTER_API_URL,
      headers: {
        'Authorization': 'Bearer [HIDDEN]',
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Gemini OpenRouter Artist'
      },
      body: sanitizeLogData(payload) // Truncate long content in logs
    }
  });

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Gemini OpenRouter Artist'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || `API Error: ${response.status}`);
    }

    // Log Response (Sanitized)
    addLog({
      id: `res-${requestId}`,
      timestamp: new Date().toISOString(),
      type: 'response',
      summary: `Success (${response.status})`,
      details: sanitizeLogData(data) // Truncate long content in logs
    });

    const openRouterResponse = data as OpenRouterResponse;
    
    if (openRouterResponse.choices && openRouterResponse.choices.length > 0) {
      const message = openRouterResponse.choices[0].message;
      let finalContent = message.content || "";

      // Handle the separate images array from OpenRouter/Gemini
      if (message.images && Array.isArray(message.images)) {
        message.images.forEach((img) => {
          if (img.image_url && img.image_url.url) {
            // Append the image as Markdown so ChatBubble can render it
            finalContent += `\n\n![Generated Image](${img.image_url.url})`;
          }
        });
      }

      return finalContent;
    } else {
      throw new Error("No choices returned from API");
    }

  } catch (error: any) {
    // Log Error
    addLog({
      id: `err-${requestId}`,
      timestamp: new Date().toISOString(),
      type: 'error',
      summary: 'API Request Failed',
      details: {
        message: error.message,
        stack: error.stack
      }
    });
    throw error;
  }
};
