
import { GoogleGenAI } from "@google/genai";

export const analyzeAnnotation = async (imageDataBase64: string, prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: imageDataBase64.split(',')[1],
            },
          },
          { text: `The user is annotating this image. ${prompt}. Provide a concise response.` }
        ]
      }
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "I couldn't analyze the screen right now. Please check your connection.";
  }
};
