
import React, { useEffect, useState, useRef } from 'react';
import { TranslationStatus } from '../types';
import { generateAudio } from '../services/geminiService';

interface TranslationOutputProps {
  translatedText: string;
  status: TranslationStatus;
  label: string;
  isRTL?: boolean;
  targetLanguage: 'ary' | 'en'; // 'ary' for Darija, 'en' for English
  onError?: (msg: string) => void;
}

export const TranslationOutput: React.FC<TranslationOutputProps> = ({ 
  translatedText, 
  status,
  label,
  isRTL = false,
  targetLanguage,
  onError
}) => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioCache, setAudioCache] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Clear cache if text changes OR if target language changes (direction reversal)
  useEffect(() => {
    stopSpeaking();
    setAudioCache(null);
  }, [translatedText, targetLanguage]);

  // Automatic Background Caching
  useEffect(() => {
    let active = true;
    if (translatedText && targetLanguage === 'ary' && status === TranslationStatus.SUCCESS) {
      // Trigger generation silently
      generateAudio(translatedText, 'ary').then(audio => {
        if (active && audio) {
          setAudioCache(audio);
        }
      }).catch(err => {
        // Silently fail in background, real error will show if user tries to click
        console.warn("Background audio pre-fetch failed", err);
      });
    }
    return () => { active = false; };
  }, [translatedText, targetLanguage, status]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const stopSpeaking = () => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (e) {}
      sourceRef.current = null;
    }
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsLoadingAudio(false);
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
      if (onError) onError('Failed to copy text to clipboard.');
    }
  };

  const playPcmAudio = (base64Audio: string) => {
    try {
      if (!audioContextRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const dataInt16 = new Int16Array(bytes.buffer);
      const audioBuffer = ctx.createBuffer(1, dataInt16.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        setIsSpeaking(false);
        sourceRef.current = null;
      };
      sourceRef.current = source;
      source.start(0);
      setIsSpeaking(true);
    } catch (e) {
      throw new Error("Failed to decode or play audio data");
    }
  };

  const handleSpeak = async () => {
    if (!translatedText) return;

    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    // Use Browser TTS for English
    if (targetLanguage === 'en') {
      try {
        const utterance = new SpeechSynthesisUtterance(translatedText);
        utterance.lang = 'en-US';
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => {
          setIsSpeaking(false);
          if (onError) onError("Browser Text-to-Speech failed.");
        };
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
        return;
      } catch (e) {
        console.error("Browser TTS failed", e);
        if (onError) onError("Browser Text-to-Speech is unavailable.");
        return;
      }
    }

    // Use Gemini TTS for Darija
    setIsLoadingAudio(true);
    try {
      // Check cache first
      let base64Audio = audioCache;
      
      // If not in cache (background load not finished or failed), fetch now
      if (!base64Audio) {
         base64Audio = await generateAudio(translatedText, 'ary'); 
         if (base64Audio) setAudioCache(base64Audio);
      }
      
      if (base64Audio) {
          playPcmAudio(base64Audio);
      } else {
         throw new Error("No audio returned");
      }
    } catch (error) {
      console.warn("Gemini TTS failed, trying browser fallback", error);
      if (onError) onError("Gemini High-Quality Voice failed. Falling back to system voice.");
      
      // Fallback to generic Arabic browser TTS
      try {
        const utterance = new SpeechSynthesisUtterance(translatedText);
        utterance.lang = 'ar'; 
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
      } catch (e) { 
        setIsSpeaking(false);
        if (onError) onError("Text-to-Speech is completely unavailable.");
      }
    } finally {
      setIsLoadingAudio(false);
    }
  };

  return (
    <div className="bg-slate-50 rounded-2xl shadow-inner border border-gray-200 overflow-hidden flex flex-col h-full min-h-[300px]">
      <div className="px-4 py-3 bg-gray-100 border-b border-gray-200 flex justify-between items-center">
        <span className={`text-sm font-semibold uppercase tracking-wider flex items-center gap-2 ${targetLanguage === 'ary' ? 'text-morocco-green' : 'text-blue-600'}`}>
            <span className={`w-2 h-2 rounded-full ${targetLanguage === 'ary' ? 'bg-morocco-green' : 'bg-blue-600'}`}></span>
            {label}
        </span>
        
        <div className="flex items-center gap-2">
            {translatedText && (
              <button
                onClick={handleSpeak}
                disabled={isLoadingAudio}
                className={`flex items-center justify-center w-8 h-8 rounded-md transition-colors ${
                  isSpeaking 
                    ? 'text-morocco-red bg-red-50' 
                    : 'text-gray-500 hover:text-morocco-green hover:bg-white/50'
                }`}
                title={isSpeaking ? "Stop speaking" : "Read aloud"}
              >
                {isLoadingAudio ? (
                  <svg className="animate-spin h-4 w-4 text-morocco-green" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : isSpeaking ? (
                  // Stop Icon
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                     <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
                  </svg>
                ) : (
                  // Voice Signal / Waveform Icon (Bars)
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path d="M12 3C12.5523 3 13 3.44772 13 4V20C13 20.5523 12.5523 21 12 21C11.4477 21 11 20.5523 11 20V4C11 3.44772 11.4477 3 12 3Z" />
                    <path d="M7 8C7.55228 8 8 8.44772 8 9V15C8 15.5523 7.55228 16 7 16C6.44772 16 6 15.5523 6 15V9C6 8.44772 6.44772 8 7 8Z" />
                    <path d="M17 8C17.5523 8 18 8.44772 18 9V15C18 15.5523 17.5523 16 17 16C16.4477 16 16 15.5523 16 15V9C16 8.44772 16.4477 8 17 8Z" />
                    <path d="M22 11C22.5523 11 23 11.4477 23 12C23 12.5523 22.5523 13 22 13C21.4477 13 21 12.5523 21 12C21 11.4477 21.4477 11 22 11Z" />
                    <path d="M2 11C2.55228 11 3 11.4477 3 12C3 12.5523 2.55228 13 2 13C1.44772 13 1 12.5523 1 12C1 11.4477 1.44772 11 2 11Z" />
                  </svg>
                )}
              </button>
            )}

            {translatedText && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-morocco-green transition-colors px-2 py-1 rounded-md hover:bg-white/50"
                title="Copy to clipboard"
              >
                {copied ? (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                      <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                    </svg>
                    Copied!
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5" />
                    </svg>
                    Copy
                  </>
                )}
              </button>
            )}
        </div>
      </div>
      
      <div className="flex-1 p-4 relative">
        {status === TranslationStatus.LOADING ? (
           <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 space-y-3">
             <div className="w-12 h-12 rounded-full border-4 border-gray-200 border-t-morocco-green animate-spin"></div>
             <p className="text-sm animate-pulse">Consulting the Genie...</p>
           </div>
        ) : status === TranslationStatus.ERROR ? (
           <div className="h-full flex flex-col items-center justify-center text-red-500 p-4 text-center">
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 mb-2">
               <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
             </svg>
             <p>Something went wrong. Please try again.</p>
           </div>
        ) : !translatedText ? (
           <div className="h-full flex items-center justify-center text-gray-300">
             <p className="text-lg italic">Translation will appear here</p>
           </div>
        ) : (
           <div 
             className={`text-lg text-gray-800 leading-relaxed font-medium ${isRTL ? 'text-right' : 'text-left'}`} 
             dir={isRTL ? 'rtl' : 'ltr'}
           >
             {translatedText}
           </div>
        )}
      </div>
      
      <div className="bg-gray-100 p-3 text-center border-t border-gray-200">
         <p className="text-xs text-gray-500">
            AI-generated translation. Accuracy may vary.
         </p>
      </div>
    </div>
  );
};
