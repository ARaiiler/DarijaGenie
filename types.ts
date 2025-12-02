export interface TranslationHistoryItem {
  id: string;
  original: string;
  translated: string;
  timestamp: number;
  direction: TranslationDirection;
}

export interface User {
  username: string;
}

export enum TranslationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type TranslationDirection = 'EN_TO_DARIJA' | 'DARIJA_TO_EN';