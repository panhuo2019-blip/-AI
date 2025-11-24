
import React, { useState } from 'react';
import { Message } from '../types';
import { Bot, User, ImageOff, Copy, Check } from 'lucide-react';

interface ChatBubbleProps {
  message: Message;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };
  
  const renderContent = (content: string) => {
    if (!content) return null;

    // 1. Markdown Image Regex: ![alt](url)
    const markdownImageRegex = /!\[(.*?)\]\((.*?)\)/g;
    
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = markdownImageRegex.exec(content)) !== null) {
      const [fullMatch, altText, imageUrl] = match;
      const index = match.index;

      // Push text before the image
      if (index > lastIndex) {
        parts.push(<span key={`text-${lastIndex}`} className="whitespace-pre-wrap">{content.substring(lastIndex, index)}</span>);
      }
      
      // Push the image
      parts.push(
        <div key={`img-${index}`} className="my-3 block">
          <ImageWithFallback src={imageUrl} alt={altText || 'Generated Content'} />
        </div>
      );
      
      lastIndex = index + fullMatch.length;
    }

    // Push remaining text
    if (lastIndex < content.length) {
      const remainingText = content.substring(lastIndex);
      // Check for standalone base64 string
      if (lastIndex === 0 && remainingText.trim().startsWith('data:image')) {
         parts.push(
          <div key="raw-img" className="my-3 block">
            <ImageWithFallback src={remainingText.trim()} alt="Raw Base64 Image" />
          </div>
         );
      } else {
        parts.push(<span key={`text-end`} className="whitespace-pre-wrap">{remainingText}</span>);
      }
    }

    return parts.length > 0 ? parts : <span className="whitespace-pre-wrap">{content}</span>;
  };

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[95%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start gap-3 group`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? 'bg-primary-600' : 'bg-emerald-600'
        }`}>
          {isUser ? <User size={16} className="text-white" /> : <Bot size={16} className="text-white" />}
        </div>

        {/* Bubble */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} w-full overflow-hidden`}>
          
          {/* User Attachments */}
          {message.images && message.images.length > 0 && (
             <div className="flex gap-2 mb-2 flex-wrap justify-end">
               {message.images.map((img, i) => (
                 <img key={i} src={img} alt="Attachment" className="h-20 w-auto rounded-lg border border-dark-700" />
               ))}
             </div>
          )}

          <div className={`relative px-4 py-3 rounded-2xl text-sm md:text-base leading-relaxed w-full break-words ${
            isUser 
              ? 'bg-primary-600 text-white rounded-tr-none' 
              : 'bg-dark-800 text-slate-200 border border-dark-700 rounded-tl-none'
          }`}>
            {renderContent(message.content)}

            {/* Copy Button for Assistant */}
            {!isUser && (
              <button
                onClick={handleCopy}
                className="absolute top-2 right-2 p-1.5 bg-dark-900/50 rounded hover:bg-dark-900 text-slate-400 hover:text-white transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="Copy Response"
              >
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
              </button>
            )}
          </div>
          <span className="text-[10px] text-slate-500 mt-1 px-1">
            {new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          </span>
        </div>
      </div>
    </div>
  );
};

// Subcomponent to handle image loading errors and display
const ImageWithFallback = ({ src, alt }: { src: string, alt: string }) => {
  const [error, setError] = React.useState(false);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-red-900/10 border border-red-900/30 rounded-lg text-red-400">
        <ImageOff size={24} className="mb-2" />
        <span className="text-xs">Failed to load image</span>
      </div>
    );
  }

  return (
    <img 
      src={src} 
      alt={alt} 
      className="rounded-lg shadow-lg max-w-full h-auto border border-dark-700 bg-black/20" 
      loading="lazy"
      onError={() => setError(true)}
    />
  );
};

export default ChatBubble;
