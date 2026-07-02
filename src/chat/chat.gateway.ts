import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { v4 as uuid } from 'uuid';
import { ChatMessage, MessageAck } from './chat.types';

const ROOM = 'main';
const MAX_HISTORY = 50;
const MAX_TEXT_LENGTH = 2000;

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private history: ChatMessage[] = [];

  handleConnection(client: Socket) {
    client.join(ROOM);
    client.emit('history', this.history);
  }

  @SubscribeMessage('message')
  handleMessage(
    @MessageBody() body: { text?: string },
    @ConnectedSocket() client: Socket,
  ): MessageAck {
    const text = body?.text?.trim();

    if (!text) {
      return { status: 'error', reason: 'Message text must not be empty' };
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return {
        status: 'error',
        reason: `Message text must not exceed ${MAX_TEXT_LENGTH} characters`,
      };
    }

    const message: ChatMessage = {
      id: uuid(),
      senderId: client.id,
      text,
      timestamp: Date.now(),
    };

    this.history.push(message);
    if (this.history.length > MAX_HISTORY) {
      this.history.shift();
    }

    this.server.to(ROOM).emit('message', message);

    return { status: 'ok', message };
  }
}
