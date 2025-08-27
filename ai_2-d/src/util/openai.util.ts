import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
export interface GeminiResult {
  text: string;
  expression: string;
}

/**
 * Hàm gọi API Gemini (Google Generative AI).
 */
export const callGemini = async (
  input: string,
  httpService: HttpService
): Promise<GeminiResult> => {
  try {
    const response = await firstValueFrom(
      httpService.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [{ text: `Tạo hội thoại và gợi ý biểu cảm từ: "${input}"` }],
            },
          ],
        },
        {
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    const content = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    return parseGeminiContent(content);
  } catch (error: any) {
    console.error("❌ Lỗi gọi Gemini:", error.response?.data || error.message);
    throw new Error("Không thể gọi API Gemini");
  }
};

/**
 * Hàm parse nội dung từ Gemini -> { text, expression }
 */
function parseGeminiContent(content: string): GeminiResult {
  return {
    text: content.split("(biểu cảm:")[0].trim(),
    expression: content.match(/biểu cảm:\s*(\w+)/)?.[1] ?? "neutral",
  };
}

export function normalizeGeminiResponse(gemini: GeminiResult): { text: string; expression: string } {
  let { text, expression } = gemini;

  // Nếu Gemini trả về quá dài => chỉ lấy câu đầu tiên hoặc câu trong dấu ngoặc kép
  if (text) {
    // Ưu tiên lấy câu trong dấu ngoặc kép
    const match = text.match(/"(.*?)"/);
    if (match) {
      text = match[1]; // lấy câu thoại trong ngoặc kép
    } else {
      // fallback: lấy câu đầu tiên
      text = text.split('\n')[0].trim();
    }
  }

  // Chuẩn hóa expression
  expression = expression?.toLowerCase() || 'neutral';

  // Nếu Gemini expression không hợp lệ thì map về neutral
  const allowedExpressions = ['neutral', 'happy', 'sad', 'angry', 'serious', 'excited', 'calm'];
  if (!allowedExpressions.includes(expression)) {
    expression = 'neutral';
  }

  return { text, expression };
}
