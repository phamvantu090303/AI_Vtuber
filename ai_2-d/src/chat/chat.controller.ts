// File: src/chat/chat.controller.ts
import { Body, Controller, Post } from '@nestjs/common';
import { ChatService } from './chat.service';

// Comment: Controller xử lý yêu cầu HTTP từ frontend.
// - Nhận input từ Live2DModelComponent qua POST /chat/conversation.
// - Gọi ChatService để xử lý và trả về JSON cho frontend.
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('/conversation')
  async handleConversation(@Body() body: { input: string }) {
    try {
      const { input } = body;
      if (!input) throw new Error('Input không được để trống');
      return await this.chatService.processConversation(input);
    } catch (error) {
      console.error('Lỗi xử lý hội thoại:', error);
      throw new Error('Không thể xử lý yêu cầu hội thoại');
    }
  }
}