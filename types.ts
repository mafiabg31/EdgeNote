
export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number; // Timestamp
  createdAt: number; // Timestamp
  stackId?: string;
  tags?: string[];
  isPinned?: boolean;
  isDeleted?: boolean;
}

export interface Stack {
  id: string;
  name: string;
  createdAt: number;
}

export interface User {
  id: string;
  username: string;
  createdAt: number;
}

export enum ViewMode {
  NOTES = 'NOTES',
  AI_SEARCH = 'AI_SEARCH',
  TRASH = 'TRASH'
}

export interface SearchMessage {
  role: 'user' | 'assistant';
  content: string;
  isThinking?: boolean;
}

export type Theme = 'classic' | 'modern' | 'minimalist';

export interface SharedNotePayload {
  title: string;
  content: string;
  tags?: string[];
  date: number;
}
