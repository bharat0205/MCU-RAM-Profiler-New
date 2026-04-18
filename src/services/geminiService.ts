import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (window as any).GEMINI_API_KEY || "" });

if (!process.env.GEMINI_API_KEY && !(window as any).GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not defined. AI features may return 401 Unauthorized.");
}

export const geminiService = {
  analyzeModel: async (modelData: any, profileResults: any) => {
    const prompt = `
      You are an expert embedded systems engineer specializing in TinyML.
      Analyze the following model profiling data and provide 3-4 concise, technical insights for an engineer.
      
      Model: ${JSON.stringify(modelData)}
      Profiling Results: ${JSON.stringify(profileResults)}
      
      Focus on:
      1. RAM efficiency and arena size optimization.
      2. Potential bottlenecks in layer execution.
      3. Hardware suitability.
      
      Format the response as a JSON array of strings.
    `;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      return JSON.parse(response.text || "[]");
    } catch (error) {
      console.error("Gemini Analysis Error:", error);
      return ["Unable to generate AI insights at this time.", "Check connectivity and API configuration."];
    }
  },

  chat: async (message: string, context: any) => {
    const prompt = `
      You are an expert embedded systems engineer specializing in TinyML.
      User Question: ${message}
      Context: ${JSON.stringify(context)}
      
      Provide a concise, technical answer. If the question is not related to TinyML or embedded systems, politely redirect the user.
    `;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      return response.text || "I'm sorry, I couldn't process that request.";
    } catch (error) {
      console.error("Gemini Chat Error:", error);
      return "Error communicating with AI.";
    }
  }
};
