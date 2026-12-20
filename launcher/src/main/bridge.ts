import { createServer, type Server, type Socket } from 'node:net';
import { info, warn } from './logger';

type MessageListener = (line: string) => void;

const PORT = 17821;
let server: Server | null = null;
const listeners = new Set<MessageListener>();

/** 启动本地通信服务 */
export function startBridge(): void {
  if (server) {
    return;
  }
  server = createServer((socket: Socket) => {
    info('bridge', 'client connected');
    socket.setEncoding('utf-8');
    let buffer = '';
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line.trim()) {
          broadcast(line.trim());
        }
      }
    });
    socket.on('close', () => {
      info('bridge', 'client disconnected');
    });
    socket.on('error', (err) => {
      warn('bridge', `socket error - ${err.message}`);
    });
  });
  server.on('error', (err) => {
    warn('bridge', `server error - ${err.message}`);
  });
  server.listen(PORT, '127.0.0.1', () => {
    info('bridge', `listening - ${PORT}`);
  });
}

/** 停止本地通信服务 */
export function stopBridge(): void {
  if (!server) {
    return;
  }
  server.close();
  server = null;
  info('bridge', 'stopped');
}

/** 广播收到的消息 */
function broadcast(line: string): void {
  for (const listener of listeners) {
    listener(line);
  }
}

/** 订阅游戏消息 */
export function onMessage(listener: MessageListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
