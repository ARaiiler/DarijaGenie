import { GoogleGenAI, Modality } from "@google/genai";
import { TranslationDirection } from "../types";

export const translateText = async (text: string, direction: TranslationDirection): Promise<string> => {
  if (!text.trim()) return "";

  // Strategy 1: Attempt to call the JAX-RS Backend
  const BACKEND_API_URL = 'http://192.168.38.212:8089/DarijaGenie/api/translator/translate';

  try {
    const response = await fetch(BACKEND_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ 
        text: text,
        direction: direction 
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.translatedText) {
         return data.translatedText.trim();
      }
    }
    console.warn(`Backend returned status ${response.status}. Switching to fallback.`);
  } catch (backendError) {
    console.warn("JAX-RS Backend unavailable. Falling back to client-side Gemini API.", backendError);
  }

  // Strategy 2: Client-side Fallback
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const model = 'gemini-2.5-flash';

    let prompt = "";
    if (direction === 'EN_TO_DARIJA') {
      prompt = `Translate the following English text to Moroccan Arabic Dialect (Darija). 
      - Provide ONLY the translation.
      - Do not include explanations.
      - Text: "${text}"`;
    } else {
      prompt = `Translate the following Moroccan Arabic Dialect (Darija) text to English.
      - Provide ONLY the translation.
      - Do not include explanations.
      - Text: "${text}"`;
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text?.trim() || "Translation failed.";

  } catch (fallbackError) {
    console.error("Both backend and fallback failed:", fallbackError);
    throw new Error("Service unavailable. Please ensure your internet connection is active.");
  }
};

export const generateAudio = async (text: string, lang: 'ary' | 'en'): Promise<string | null> => {
  // If English, we prefer Browser TTS (handled in component), returning null here implies no AI audio needed.
  if (lang === 'en') {
    return null; 
  }
  
  if (!text || !text.trim()) {
    return null;
  }

  // For Darija, use Gemini TTS
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [
        { 
          parts: [{ text: text }] 
        }
      ],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' }, 
          },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!audioData) {
      console.warn("Gemini TTS returned no audio data. Response:", JSON.stringify(response.candidates, null, 2));
      // Return null to allow fallback to browser TTS
      return null;
    }
    return audioData;
  } catch (error) {
    console.error("Gemini TTS API error:", error);
    // Return null to allow fallback to browser TTS
    return null;
  }
};