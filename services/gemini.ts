import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { FruitAnalysis, ImageSize, VoiceName } from "../types";

// Helper to manage the API Key selection for paid features
export const checkAndSelectApiKey = async (): Promise<boolean> => {
  if (window.aistudio) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      return true; // Assume success after modal interaction as per instructions
    }
    return true;
  }
  return true; // Fallback if not running in the specific environment
};

const getAIClient = () => {
  // Always create a new instance to pick up potentially newly selected keys
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- VISION ANALYSIS (Scanner) ---
export const analyzeFruitQuality = async (base64Image: string): Promise<FruitAnalysis> => {
  const ai = getAIClient();
  
  const analysisSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING, description: "A brief 1-sentence summary of the fruit batch quality in Chinese (Simplified)." },
      totalCount: { type: Type.INTEGER, description: "Total number of fruits detected." },
      goodCount: { type: Type.INTEGER, description: "Number of high-quality, unblemished fruits." },
      defectiveCount: { type: Type.INTEGER, description: "Number of fruits with defects (bruises, rot, spots)." },
      qualityScore: { type: Type.INTEGER, description: "Overall quality score from 0 (worst) to 100 (best)." },
      issues: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: "List of specific defects found (e.g., 'Brown spots', 'Shriveling', 'Bruising') in Chinese (Simplified)." 
      }
    },
    required: ["summary", "totalCount", "goodCount", "defectiveCount", "qualityScore", "issues"]
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: "你是一位农业质量控制AI专家。请分析这张油甘果（Amla）的照片。识别果实并根据视觉外观（颜色、表皮纹理、斑点）对质量进行分类。请提供结构化的质量报告，所有文本描述必须使用简体中文。" }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: analysisSchema,
      temperature: 0.1 // Low temperature for consistent analysis
    }
  });

  const text = response.text;
  if (!text) throw new Error("No analysis returned");
  return JSON.parse(text) as FruitAnalysis;
};

// --- STORY GENERATION ---
export const generateStory = async (topic: string): Promise<string> => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `请用简体中文写一个简短、有趣的儿童故事（约150-200字），主题是：${topic}。故事应该适合幼儿阅读，通过生动的语言传达积极的寓意。`,
    config: {
      temperature: 0.8
    }
  });
  
  return response.text || "很久很久以前...";
};

// --- IMAGE GENERATION (Illustrations) ---
export const generateIllustration = async (prompt: string, size: ImageSize): Promise<string> => {
  await checkAndSelectApiKey(); // Ensure paid key for pro-image model
  
  const ai = getAIClient();
  
  // Using generateContent for nano banana series as per guidelines
  // But wait, user requested gemini-3-pro-image-preview which supports imageSize
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [
        { text: `A colorful, cute, children's book illustration style: ${prompt}` }
      ]
    },
    config: {
      imageConfig: {
        imageSize: size,
        aspectRatio: "1:1"
      }
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image generated");
};

// --- TEXT TO SPEECH ---
export const generateSpeech = async (text: string, voiceName: VoiceName = 'Kore'): Promise<AudioBuffer> => {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName }
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  // Decode audio
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
  
  // Implementing the manual PCM decode from guidelines:
  const dataInt16 = new Int16Array(bytes.buffer);
  const numChannels = 1;
  const sampleRate = 24000;
  const frameCount = dataInt16.length / numChannels;
  const buffer = audioContext.createBuffer(numChannels, frameCount, sampleRate);
  
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert Int16 to Float32 (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  
  return buffer;
};

// --- CHAT ---
export const createChat = (systemInstruction?: string) => {
  const ai = getAIClient();
  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: systemInstruction || "你是一个油甘果（Amla）农场应用的智能助手。请用简体中文回答关于水果种植、品质检测和营养价值的问题。"
    }
  });
};