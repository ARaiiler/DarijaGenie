import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { AuthPage } from './components/AuthPage';
import { TranslationInput } from './components/TranslationInput';
import { TranslationOutput } from './components/TranslationOutput';
import { HistorySection } from './components/HistorySection';
import { translateText } from './services/geminiService';
import { getUserHistory, addToUserHistory } from './services/authService';
import { TranslationStatus, TranslationDirection, TranslationHistoryItem, User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  
  const [inputText, setInputText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [status, setStatus] = useState<TranslationStatus>(TranslationStatus.IDLE);
  const [direction, setDirection] = useState<TranslationDirection>('EN_TO_DARIJA');
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);

  // Fetch history when user logs in
  useEffect(() => {
    if (user) {
      const loadHistory = async () => {
         const data = await getUserHistory(user.username);
         setHistory(data);
      };
      loadHistory();
    } else {
      setHistory([]);
    }
  }, [user]);

  const saveToHistory = async (original: string, translated: string, dir: TranslationDirection) => {
    if (!user) return;

    const newItem: TranslationHistoryItem = {
      id: Date.now().toString(),
      original,
      translated,
      timestamp: Date.now(),
      direction: dir
    };

    // Optimistic UI update
    const updatedHistory = [newItem, ...history].slice(0, 5);
    setHistory(updatedHistory);

    // Save to Backend
    await addToUserHistory(user.username, newItem);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;

    setStatus(TranslationStatus.LOADING);
    setTranslatedText(''); // Clear previous result while loading

    try {
      const result = await translateText(inputText, direction);
      setTranslatedText(result);
      setStatus(TranslationStatus.SUCCESS);
      saveToHistory(inputText, result, direction);
    } catch (error) {
      console.error(error);
      setStatus(TranslationStatus.ERROR);
    }
  };

  const handleSwap = () => {
    setDirection(prev => prev === 'EN_TO_DARIJA' ? 'DARIJA_TO_EN' : 'EN_TO_DARIJA');
    if (translatedText) {
      setInputText(translatedText);
    } else {
      setInputText('');
    }
    setTranslatedText('');
    setStatus(TranslationStatus.IDLE);
  };

  const handleRestoreHistory = (item: TranslationHistoryItem) => {
    setDirection(item.direction);
    setInputText(item.original);
    setTranslatedText(item.translated);
    setStatus(TranslationStatus.SUCCESS);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    // Basic local clear for now, ideally strictly backend logic
    setHistory([]);
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
       setUser(null);
       setTranslatedText('');
       setInputText('');
    }
  };

  // Determine props based on direction
  const isEnToDarija = direction === 'EN_TO_DARIJA';
  const inputLabel = isEnToDarija ? 'English' : 'Darija';
  const outputLabel = isEnToDarija ? 'Darija' : 'English';
  const inputLangCode = isEnToDarija ? 'en-US' : 'ar-MA';
  const outputLangCode = isEnToDarija ? 'ary' : 'en';

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <Header user={user} onLogout={user ? handleLogout : undefined} />
      
      {!user ? (
        <AuthPage onLogin={setUser} />
      ) : (
        <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 animate-in fade-in duration-500">
          <div className="max-w-5xl mx-auto space-y-8">
            
            <div className="text-center space-y-2 mb-8">
              <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
                Translate {isEnToDarija ? 'English to Darija' : 'Darija to English'}
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Bridge the language gap with AI-powered translations optimized for the Moroccan dialect.
              </p>
            </div>

            {/* Grid Container with Swap Button in middle */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
              
              {/* Input Column */}
              <div className="h-full min-h-[400px]">
                <TranslationInput 
                  value={inputText}
                  onChange={setInputText}
                  onTranslate={handleTranslate}
                  isLoading={status === TranslationStatus.LOADING}
                  label={inputLabel}
                  isRTL={!isEnToDarija}
                  languageCode={inputLangCode}
                />
              </div>

              {/* Swap Button Column */}
              <div className="flex justify-center md:h-full md:items-center relative z-10">
                 <button 
                   onClick={handleSwap}
                   className="p-3 rounded-full bg-white border border-gray-200 shadow-md text-gray-500 hover:text-morocco-red hover:border-red-100 hover:bg-red-50 hover:shadow-lg transition-all duration-200 transform active:scale-95 group"
                   title="Swap languages"
                 >
                   <svg 
                     xmlns="http://www.w3.org/2000/svg" 
                     fill="none" 
                     viewBox="0 0 24 24" 
                     strokeWidth={2} 
                     stroke="currentColor" 
                     className="w-5 h-5 group-hover:rotate-180 transition-transform duration-300"
                   >
                     <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                   </svg>
                 </button>
              </div>

              {/* Output Column */}
              <div className="h-full min-h-[400px]">
                <TranslationOutput 
                  translatedText={translatedText}
                  status={status}
                  label={outputLabel}
                  isRTL={isEnToDarija}
                  targetLanguage={outputLangCode}
                />
              </div>
            </div>

            {/* History Section */}
            <HistorySection 
              history={history} 
              onRestore={handleRestoreHistory} 
              onClear={handleClearHistory}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12 border-t border-gray-200">
               <FeatureCard 
                 icon="⚡"
                 title="Instant Translation"
                 description="Powered by Gemini Flash for lightning-fast results."
               />
               <FeatureCard 
                 icon="🇲🇦"
                 title="Authentic Dialect"
                 description="Specifically tuned for Moroccan Darija, not MSA."
               />
               <FeatureCard 
                 icon="🔒"
                 title="Secure & Private"
                 description="Your translations are processed securely."
               />
            </div>

          </div>
        </main>
      )}

      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex justify-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} DarijaGenie. Built by Raiiler.</p>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard: React.FC<{icon: string, title: string, description: string}> = ({ icon, title, description }) => (
  <div className="flex flex-col items-center text-center p-4">
    <div className="text-3xl mb-3">{icon}</div>
    <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
    <p className="text-sm text-gray-500">{description}</p>
  </div>
);

export default App;
