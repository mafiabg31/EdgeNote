
import { Note, Stack, User } from '../types';

const STORAGE_KEY_PREFIX = 'edgenote_';
const STORAGE_KEY_USERS = 'edgenote_users_v1';

// Helper to generate IDs safely
const generateId = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// --- AUTHENTICATION ---

export const registerUser = (username: string): User | null => {
  try {
    const usersStr = localStorage.getItem(STORAGE_KEY_USERS);
    const users: User[] = usersStr ? JSON.parse(usersStr) : [];
    
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return null; // User exists
    }

    const newUser: User = {
      id: generateId(),
      username,
      createdAt: Date.now()
    };

    users.push(newUser);
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    return newUser;
  } catch (e) {
    console.error("Registration failed", e);
    return null;
  }
};

export const loginUser = (username: string): User | null => {
  try {
    const usersStr = localStorage.getItem(STORAGE_KEY_USERS);
    const users: User[] = usersStr ? JSON.parse(usersStr) : [];
    return users.find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
  } catch (e) {
    console.error("Login failed", e);
    return null;
  }
};

// --- DATA MANAGEMENT ---

export const getNotes = (userId: string): Note[] => {
  try {
    const key = `${STORAGE_KEY_PREFIX}notes_${userId}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load notes", e);
    return [];
  }
};

export const saveNotes = (userId: string, notes: Note[]): void => {
  try {
    const key = `${STORAGE_KEY_PREFIX}notes_${userId}`;
    localStorage.setItem(key, JSON.stringify(notes));
  } catch (e) {
    console.error("Failed to save notes", e);
  }
};

export const getStacks = (userId: string): Stack[] => {
  try {
    const key = `${STORAGE_KEY_PREFIX}stacks_${userId}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load stacks", e);
    return [];
  }
};

export const saveStacks = (userId: string, stacks: Stack[]): void => {
  try {
    const key = `${STORAGE_KEY_PREFIX}stacks_${userId}`;
    localStorage.setItem(key, JSON.stringify(stacks));
  } catch (e) {
    console.error("Failed to save stacks", e);
  }
};

export const createNote = (stackId?: string): Note => {
  const now = Date.now();
  return {
    id: generateId(),
    title: '',
    content: '',
    createdAt: now,
    updatedAt: now,
    stackId: stackId,
    tags: [],
    isPinned: false,
    isDeleted: false
  };
};

export const createStack = (name: string): Stack => {
  return {
    id: generateId(),
    name,
    createdAt: Date.now(),
  };
};
