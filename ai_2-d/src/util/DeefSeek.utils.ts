import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface DeepSeekResult {
  text: string;
  expression: string;
}

export const callDeepSeek = async (
  text: string,
  expression: string,
  httpService: HttpService,
): Promise<DeepSeekResult> => {
  try {
    const response = await firstValueFrom(
      httpService.post(
        'https://api.deepseek.com/chat/completions',
        {
          model: 'deepseek-chat',
          messages: [
            {
              role: 'user',
              content: `Hãy trả lời dưới dạng JSON hợp lệ với format:
              {
                "text": "câu trả lời ngắn gọn",
                "expression": "vui|buồn|ngạc nhiên|bình thường"
              }
              
              Văn bản: "${text}"
              Biểu cảm gợi ý: "${expression}"`,
            },
          ],
          max_tokens: 300,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`, // 🔑 DeepSeek dùng Bearer chứ không phải x-api-key
            'Content-Type': 'application/json',
          },
        },
      ),
    );

    // DeepSeek API theo format OpenAI => lấy content từ assistant
    const completion: string =
      response.data?.choices?.[0]?.message?.content ?? '';

    let parsed: any = {};
    try {
      parsed = JSON.parse(completion);
    } catch (err) {
      console.warn('⚠️ Không parse được JSON, fallback sang raw text');
      parsed = { text: completion, expression };
    }

    // Lọc dữ liệu an toàn
    return {
      text: typeof parsed.text === 'string' ? parsed.text.trim() : text,
      expression:
        typeof parsed.expression === 'string'
          ? parsed.expression.trim()
          : expression,
    };
  } catch (error: any) {
    console.error(
      '❌ Lỗi gọi DeepSeek:',
      error.response?.data || error.message,
    );
    return { text, expression };
  }
};
