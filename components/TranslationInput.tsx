
import React, { useEffect, useRef, useState } from 'react';

interface TranslationInputProps {
  value: string;
  onChange: (value: string) => void;
  onTranslate: () => void;
  isLoading: boolean;
  label: string;
  isRTL?: boolean;
  languageCode: string; // 'en-US' or 'ar-MA'
  onError?: (msg: string) => void;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export const TranslationInput: React.FC<TranslationInputProps> = ({ 
  value, 
  onChange, 
  onTranslate,
  isLoading,
  label,
  isRTL = false,
  languageCode,
  onError
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [value]);

  // Auto-focus on label change (direction swap)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [label]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      onTranslate();
    }
  };

  const toggleListening = () => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (onError) onError("Speech recognition is not supported in this browser.");
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      setIsListening(false);
      return;
    }

    if (recognitionRef.current) {
        try {
            recognitionRef.current.abort();
        } catch(e) {}
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = languageCode;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      
      let msg = "Microphone error";
      switch (event.error) {
        case 'no-speech': msg = "Is your microphone on? No speech detected."; break;
        case 'not-allowed':
        case 'service-not-allowed': msg = "Access denied. Check your microphone permissions."; break;
        case 'audio-capture': msg = "No microphone found on your device."; break;
        case 'network': msg = "Network error. Check connection."; break;
        case 'aborted': return; // Ignore voluntary stops
        default: msg = `Microphone error: ${event.error}`;
      }
      
      if (onError) onError(msg);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      const currentVal = valueRef.current;
      const newValue = currentVal ? `${currentVal} ${transcript}` : transcript;
      onChange(newValue);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      console.error("Failed to start recognition:", err);
      setIsListening(false);
      if (onError) onError("Failed to start speech recognition.");
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full min-h-[300px]">
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
        <span className="text-sm font-semibold text-gray-700 uppercase tracking-wider">{label}</span>
        <div className="flex items-center gap-3">
          
          <button
            onClick={toggleListening}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors text-xs font-medium ${
              isListening 
                ? 'text-red-600 bg-red-50 animate-pulse' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            }`}
            title={isListening ? "Stop listening" : "Speak text"}
          >
            {isListening ? (
               <>
                 <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                  Listening...
               </>
            ) : (
                // Microphone Icon
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
                  <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
                </svg>
            )}
          </button>

          {value && (
              <button 
                  onClick={() => onChange('')}
                  className="text-xs text-gray-400 hover:text-red-500 transition-colors"
              >
                  Clear
              </button>
          )}
        </div>
      </div>
      <div className="flex-1 p-4 relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          dir={isRTL ? 'rtl' : 'ltr'}
          placeholder={isListening ? "Listening..." : `Type, paste, or speak ${label} text here...`}
          className={`w-full h-full resize-none border-none outline-none text-lg text-gray-800 placeholder-gray-400 bg-transparent min-h-[200px] ${isRTL ? 'text-right' : 'text-left'}`}
          spellCheck="false"
        />
        <div className={`absolute bottom-4 ${isRTL ? 'left-4' : 'right-4'}`}>
           {value.length > 0 && (
             <span className="text-xs text-gray-400">{value.length} chars</span>
           )}
        </div>
      </div>
      <div className="p-4 border-t border-gray-100 bg-white">
        <button
          onClick={onTranslate}
          disabled={isLoading || !value.trim()}
          className={`w-full py-3 px-6 rounded-xl font-semibold text-white shadow-md transition-all duration-200 flex items-center justify-center gap-2 relative overflow-hidden
            ${!value.trim() && !isLoading
              ? 'bg-gray-300 cursor-not-allowed' 
              : isLoading 
                ? 'bg-morocco-red cursor-wait' 
                : 'bg-morocco-red hover:bg-red-700 hover:shadow-lg active:transform active:scale-[0.98]'
            }`}
        >
          {isLoading && (
             <div className="absolute inset-0 bg-white/20 animate-pulse pointer-events-none"></div>
          )}
          
          <div className="relative z-10 flex items-center gap-2">
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Translating...</span>
              </>
            ) : (
              <>
                <span>Translate</span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </>
            )}
          </div>
        </button>
      </div>
    </div>
  );
};
