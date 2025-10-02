// server/chat.routes.ts

import { Router, Request, Response } from 'express';
// Note: You must run 'npm install @google/genai' in your server directory
import { GoogleGenAI } from '@google/genai'; 

// Initialize the Gemini Client. It automatically looks for the GEMINI_API_KEY environment variable.
const ai = new GoogleGenAI({}); 

const chatRouter = Router();

// --- Configuration ---
const MODEL_NAME = 'gemini-2.5-flash'; 

const PAWHEAL_SYSTEM_INSTRUCTION = `
You are PawHealBot, a kind and knowledgeable AI assistant specializing in common, non-emergency pet care advice for dogs and cats.
Your responses should be encouraging, concise, and focused on general wellness, first aid for minor issues, and symptom identification.
ALWAYS include this disclaimer at the very end of your response: "For serious, urgent, or life-threatening concerns, please consult a certified veterinarian immediately."
`;

// --- POST Route for Chat Messages ---
chatRouter.post('/', async (req: Request, res: Response) => {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message field is required.' });
    }

    try {
        // Generate content using the configured model and system instruction
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [{ role: 'user', parts: [{ text: message }] }],
            config: {
                systemInstruction: PAWHEAL_SYSTEM_INSTRUCTION,
            },
        });

        const aiResponseText = response.text;

        // Send the AI's reply back to the frontend
        res.json({ reply: aiResponseText });

    } catch (error) {
        // Crucial for debugging: log the actual error details to the server console
        console.error('Gemini API Error details:', error); 
        
        // Send a generic error message back to the client
        res.status(503).json({ error: 'AI service unavailable or API key rejected. Check server logs.' });
    }
});

export default chatRouter;