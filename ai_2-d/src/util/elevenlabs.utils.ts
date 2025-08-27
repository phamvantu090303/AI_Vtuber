// File: src/chat/elevenlabs.util.ts
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

// Kiểu dữ liệu trả về cho ChatService
export interface ElevenLabsResult {
  audioUrl: string;
  phonemes: string[];
}

/**
 * Hàm gọi API ElevenLabs để tạo audio.
 * @param text Văn bản cần chuyển thành giọng nói
 * @param httpService Instance HttpService (nên inject từ NestJS DI)
 * @returns {ElevenLabsResult}
 */
export const callElevenLabs = async (
  text: string,
  httpService: HttpService,
): Promise<ElevenLabsResult> => {
  try {
    const response = await firstValueFrom(
      httpService.post<ArrayBuffer>(
        'https://api.elevenlabs.io/v1/text-to-speech/RmcV9cAq1TByxNSgbii7',
        { text },
        {
          headers: {
            'xi-api-key': process.env.ELEVENLABS_API_KEY ?? '',
            'Content-Type': 'application/json',
          },
          responseType: 'arraybuffer', // Quan trọng: nhận audio dạng binary
        },
      ),
    );

    // Convert Buffer sang base64 và tạo data URL
    const audioBuffer = Buffer.from(response.data);
    const audioBase64 = audioBuffer.toString('base64');
    const audioUrl = `data:audio/mpeg;base64,${audioBase64}`;

    return {
      audioUrl,
      phonemes: [], // hiện tại chưa có phonemes từ ElevenLabs API
    };
  } catch (error) {
    console.error('Lỗi gọi ElevenLabs:', error);
    throw new Error('Không thể gọi API ElevenLabs');
  }
};
