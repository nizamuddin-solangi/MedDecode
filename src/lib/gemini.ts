import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || '';

if (!apiKey) {
  console.warn('GEMINI_API_KEY is missing in environment variables.');
}

// The client is used on the server side (in Route Handlers / API endpoints)
export const ai = new GoogleGenAI({ apiKey });
