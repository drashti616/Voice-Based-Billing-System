import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

console.log('Connecting to socket at:', SOCKET_URL);

export const socket = io(SOCKET_URL, {
  autoConnect: true,
  transports: ['websocket', 'polling'], // WebSocket first (fast), polling as fallback
  timeout: 5000,                        // fail fast instead of hanging
  extraHeaders: {
    'ngrok-skip-browser-warning': 'true',
  }
});

export const connectSocket = () => {
  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export default socket;
