import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { callGemini, GeminiResult, normalizeGeminiResponse } from '../util/openai.util';
import { callElevenLabs, ElevenLabsResult } from '../util/elevenlabs.utils';
import { callDeepSeek } from 'src/util/DeefSeek.utils';

@Injectable()
export class ChatService {
  constructor(private readonly httpService: HttpService) {}  /**

   * @param input Nội dung người dùng gửi từ frontend
   * @returns { text, expression, audioUrl, phonemes }
   */
  async processConversation(input: string): Promise<{
    text: string;
    expression: string;
    audioUrl: string;
    phonemes: string[];
  }> {
    try {
      if (!input) {
        throw new Error('Input không được để trống');
      }

      // Bước 1: Gọi Gemini
      const geminiResponse: GeminiResult = await callGemini(
        input,
        this.httpService,
      );

      // Chuẩn hóa dữ liệu Gemini trả về
      let { text, expression } = normalizeGeminiResponse(geminiResponse);

      console.log('✅ Sau khi lọc text:', text);
      console.log('✅ Sau khi lọc expression:', expression);

      expression = expression ?? 'neutral';

      const deepseekResponse = await callDeepSeek(
        text,
        expression,
        this.httpService,
      );

      text = deepseekResponse.text || text;
      expression = deepseekResponse.expression || expression || 'neutral';

      console.log('DeepSeek Response:', deepseekResponse);

      // Bước 3: Gọi ElevenLabs
      const elevenLabsResponse: ElevenLabsResult = await callElevenLabs(
        text,
        this.httpService,
      );

      // Trả về dữ liệu cuối cùng cho frontend
      return {
        text,
        expression,
        audioUrl: elevenLabsResponse.audioUrl,
        phonemes: elevenLabsResponse.phonemes ?? [],
      };
    } catch (error: unknown) {
      console.error('❌ Lỗi trong ChatService:', error);
      throw new Error('Không thể xử lý hội thoại');
    }
  }
}
