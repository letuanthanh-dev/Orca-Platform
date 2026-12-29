import { Client, IMessage } from '@stomp/stompjs';
import { ChatMessageItem, ChatPollItem } from './types';

export function getWsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_ENDPOINT) return process.env.NEXT_PUBLIC_WS_ENDPOINT;
  if (typeof window !== 'undefined') {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const { host } = window.location;
    return `${wsProto}//${host}/ws-orca`;
  }
  return 'ws://localhost:8080/ws-orca';
}

export interface OrcaStompClientOptions {
  roomId: string;
  accessToken?: string | null;
  onMessage: (msg: ChatMessageItem) => void;
  onPinnedChange?: (msg: ChatMessageItem) => void;
  onPollChange?: (poll: ChatPollItem) => void;
}

export function createOrcaStompClient(options: OrcaStompClientOptions): Client {
  const { roomId, accessToken, onMessage, onPinnedChange, onPollChange } = options;
  const client = new Client({
    brokerURL: getWsUrl(),
    reconnectDelay: 4000,
    connectHeaders: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    onConnect: () => {
      client.subscribe(`/topic/rooms/${roomId}`, (frame: IMessage) => {
        try {
          onMessage(JSON.parse(frame.body) as ChatMessageItem);
        } catch {}
      });
      if (onPinnedChange) {
        client.subscribe(`/topic/rooms/${roomId}/pin`, (frame: IMessage) => {
          try {
            onPinnedChange(JSON.parse(frame.body) as ChatMessageItem);
          } catch {}
        });
      }
      if (onPollChange) {
        client.subscribe(`/topic/rooms/${roomId}/polls`, (frame: IMessage) => {
          try {
            onPollChange(JSON.parse(frame.body) as ChatPollItem);
          } catch {}
        });
      }
    },
  });
  return client;
}

export class OrcaRealtimeSocket {
  private client: Client | null = null;

  connect(
    roomId: string,
    accessToken: string | null,
    onMessage: (msg: ChatMessageItem) => void,
    onPinnedChange?: (msg: ChatMessageItem) => void,
    onPollChange?: (poll: ChatPollItem) => void
  ) {
    this.disconnect();
    this.client = createOrcaStompClient({
      roomId,
      accessToken,
      onMessage,
      onPinnedChange,
      onPollChange,
    });
    this.client.activate();
  }

  disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }
  }
}
