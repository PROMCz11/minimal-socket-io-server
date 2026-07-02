# temp-socketio-server

Minimal NestJS + Socket.IO server for a single chat room. Clients connect, receive
recent message history, and broadcast messages to everyone else in the room.

## Run

```bash
npm install
npm run start:dev   # http://localhost:3000 (WS on the same port)
```

Port defaults to `3000`, override with `PORT=xxxx npm run start:dev`.

## Concepts

- **One room**: every connected client is auto-joined to a single hardcoded room
  (`"main"`). There is no join/leave event — connecting is joining.
- **History**: the server keeps the last 50 messages in memory (lost on restart)
  and sends them to each client right after connection.
- **Broadcast**: when a client sends a message, it's stored and re-emitted to
  **everyone** in the room, including the sender — so all clients render messages
  the same way, from the same event.
- **Ack**: the `message` event supports a Socket.IO ack callback. The server
  calls it once the message has been stored and broadcast, confirming delivery.

## Events

### Server → Client

| Event     | Payload                | When                                             |
|-----------|-------------------------|---------------------------------------------------|
| `history` | `ChatMessage[]`          | Sent once, right after a client connects.          |
| `message` | `ChatMessage`             | Sent to all clients in the room whenever anyone sends a message (including the sender). |

### Client → Server

| Event     | Payload            | Ack response                        | Description                    |
|-----------|---------------------|--------------------------------------|---------------------------------|
| `message` | `{ text: string }`  | `MessageAck` (see below)             | Send a message to the room.    |

## Types

```ts
interface ChatMessage {
  id: string;         // uuid
  senderId: string;    // socket.id of the sender
  text: string;
  timestamp: number;   // ms epoch
}

type MessageAck =
  | { status: 'ok'; message: ChatMessage }
  | { status: 'error'; reason: string };
```

Validation errors (empty text, text over 2000 chars) are returned via the ack
as `{ status: 'error', reason }` — they do not throw or disconnect the client.

## Client usage example

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('history', (messages) => {
  console.log('history:', messages);
});

socket.on('message', (message) => {
  console.log('new message:', message);
});

socket.emit('message', { text: 'hello room' }, (ack) => {
  if (ack.status === 'ok') {
    console.log('delivered:', ack.message);
  } else {
    console.error('rejected:', ack.reason);
  }
});
```
