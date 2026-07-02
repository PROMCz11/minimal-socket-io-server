export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

export type MessageAck =
  | { status: 'ok'; message: ChatMessage }
  | { status: 'error'; reason: string };
