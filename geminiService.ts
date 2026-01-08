
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeScrollSequence(base64Frames: string[]): Promise<number[]> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { text: `这些是从一段手机滚动录屏中提取的连续帧。请分析这些图片，找出每一帧相对于上一帧向下滚动的有效像素距离（即拼接时，当前帧顶部需要与上一帧拼接的位置）。
          返回一个 JSON 数组，包含 ${base64Frames.length - 1} 个数字。第一个数字是第2帧相对于第1帧的垂直位移，第二个是第3帧相对于第2帧的位移，依此类推。
          注意：如果图片完全重叠，位移为0；如果没有重叠，位移为图片高度。请确保数值精准。` },
          ...base64Frames.map(data => ({ inlineData: { mimeType: 'image/jpeg', data } }))
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            offsets: {
              type: Type.ARRAY,
              items: { type: Type.NUMBER }
            }
          },
          required: ["offsets"]
        }
      }
    });

    const result = JSON.parse(response.text);
    return result.offsets || [];
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    // 降级策略：默认偏移
    return new Array(base64Frames.length - 1).fill(200);
  }
}

export async function fileToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}
