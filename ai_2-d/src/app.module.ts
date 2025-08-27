// File: src/app.module.ts
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';

@Module({
  imports: [
    HttpModule, // Import HttpModule để sử dụng HttpService
  ],
  controllers: [ChatController],
  providers: [ChatService],
})
export class AppModule {}