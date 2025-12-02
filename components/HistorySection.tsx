import React, { useState } from 'react';
import { TranslationHistoryItem } from '../types';

interface HistorySectionProps {
  history: TranslationHistoryItem[];
  onRestore: (item: TranslationHistoryItem) => void;
  onClear: () => void;
}

export const HistorySection: React.FC<HistorySectionProps> = ({ history, onRestore, onClear }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to clear your translation history? This cannot be undone.')) {
      onClear();
    }
  };

  if (history.length === 0) return null;

  return (
    <div className="w-full max-w-5xl mx-auto mt-8 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors group"
      >
        <span className="font-semibold text-gray-700 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-500 group-hover:text-morocco-red transition-colors">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Recent Translations
        </span>
        <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-400 bg-white px-2 py-1 rounded-full border border-gray-200">
                {history.length} saved
            </span>
            <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth={2} 
                stroke="currentColor" 
                className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
        </div>
      </button>
      
      {isOpen && (
        <div className="divide-y divide-gray-100 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-2 bg-red-50/50 flex justify-end border-b border-gray-100/50">
             <button 
                 onClick={handleClear}
                 className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 transition-colors px-2 py-1.5 rounded hover:bg-red-100"
             >
                 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                     <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z" clipRule="evenodd" />
                 </svg>
                 Clear History
             </button>
          </div>
          {history.map((item) => (
            <div 
                key={item.id} 
                onClick={() => onRestore(item)} 
                className="p-4 hover:bg-red-50 cursor-pointer transition-all duration-200 group border-l-4 border-transparent hover:border-morocco-red"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                        item.direction === 'EN_TO_DARIJA' 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'bg-green-100 text-green-700'
                    }`}>
                        {item.direction === 'EN_TO_DARIJA' ? 'EN → DARIJA' : 'DARIJA → EN'}
                    </span>
                    <span className="text-xs text-gray-400">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
                <span className="text-xs text-morocco-red opacity-0 group-hover:opacity-100 font-medium transition-opacity">
                    Click to restore
                </span>
              </div>
              
              <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center">
                <p className="text-gray-600 text-sm line-clamp-1 font-medium" dir={item.direction === 'EN_TO_DARIJA' ? 'ltr' : 'rtl'}>
                    {item.original}
                </p>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-gray-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
                <p className="text-gray-900 text-sm line-clamp-1 font-semibold" dir={item.direction === 'EN_TO_DARIJA' ? 'rtl' : 'ltr'}>
                    {item.translated}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};