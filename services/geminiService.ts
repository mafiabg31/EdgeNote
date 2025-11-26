import { GoogleGenAI } from "@google/genai";
import { Note } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const stripHeavyContent = (content: string): string => {
  if (!content) return "";
  
  // 1. Remove base64 images explicitly first to save massive string processing
  let cleaned = content.replace(/<img[^>]*src=["']data:image\/[^"']+["'][^>]*>/g, '[Image]');
  
  // 2. Create a temporary DOM element to strip all HTML tags and get plain text
  // This ensures the AI reads "Hello" instead of "<div><b>Hello</b></div>"
  // We use a simple regex approach for environments where DOM might not be fully available during SSR,
  // but since this is client-side React, we can also use a robust regex for safety.
  
  // Replace block tags with newlines to preserve structure
  cleaned = cleaned.replace(/<\/div>/ig, '\n');
  cleaned = cleaned.replace(/<\/p>/ig, '\n');
  cleaned = cleaned.replace(/<br\s*\/?>/ig, '\n');
  cleaned = cleaned.replace(/<\/li>/ig, '\n');
  
  // Strip all remaining tags
  cleaned = cleaned.replace(/<[^>]+>/g, '');
  
  // Collapse multiple newlines/spaces
  cleaned = cleaned.replace(/\n\s*\n/g, '\n').trim();
  
  return cleaned;
};

export const askGeminiAboutNotes = async (query: string, notes: Note[]): Promise<string> => {
  try {
    // Prepare a context-rich prompt
    const notesContext = notes.map(n => 
      `---
      ID: ${n.id}
      Title: ${n.title || 'Untitled'}
      Date: ${new Date(n.updatedAt).toLocaleDateString()}
      Content: ${stripHeavyContent(n.content)}
      ---`
    ).join('\n');

    const prompt = `
    You are a helpful, intelligent personal knowledge assistant for a note-taking app.
    
    Here is the user's current collection of notes:
    ${notesContext}

    User Query: "${query}"

    Instructions:
    1. Answer the user's query based strictly on the provided notes.
    2. If the answer is found in the notes, cite the note title (or "Untitled" if missing) in your response.
    3. If the answer cannot be found in the notes, state that clearly, but you may offer general knowledge if it helps contextualize why it's missing (optional).
    4. Keep the tone professional, concise, and helpful.
    5. Format your response with Markdown (bolding key terms, lists where appropriate).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "I couldn't generate a response based on your notes.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I encountered an error while searching your notes. Please check your connection or API key.";
  }
};

export const fixGrammar = async (text: string): Promise<string> => {
  try {
    const prompt = `
    You are a professional editor. 
    Correct the grammar, spelling, and punctuation of the following text.
    Return ONLY the corrected text. Do not add any conversational filler, quotes, or markdown formatting unless the original text had it.
    
    Text to correct:
    ${text}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Gemini Grammar Fix Error:", error);
    return text; // Return original on error
  }
};