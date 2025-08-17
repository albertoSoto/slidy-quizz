import { NextApiRequest } from 'next';
import { initSocketIO, SocketIONextApiResponse } from '@/lib/socketio';

export default function handler(req: NextApiRequest, res: SocketIONextApiResponse) {
  console.log(`Socket API called: ${req.method} ${req.url}`);
  console.log('Headers:', req.headers);
  
  if (!res.socket.server.io) {
    console.log('Starting Socket.IO server');
    initSocketIO(res);
  } else {
    console.log('Socket.IO server already exists');
  }

  // Don't end the response - let Socket.IO handle it
  console.log('Handler completed, Socket.IO should handle the request');
}

// Disable body parsing for WebSocket connections
export const config = {
  api: {
    bodyParser: false,
  },
};