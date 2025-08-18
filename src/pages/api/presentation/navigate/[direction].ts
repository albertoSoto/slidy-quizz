import { NextApiRequest, NextApiResponse } from 'next';
import { PresentationService } from '@/lib/presentation';
import { SocketIONextApiResponse } from '@/lib/socketio';

export default function handler(req: NextApiRequest, res: SocketIONextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { direction } = req.query;
    
    if (!direction || (direction !== 'next' && direction !== 'previous')) {
      return res.status(400).json({ error: 'Invalid direction. Must be "next" or "previous"' });
    }

    const result = PresentationService.navigateSlide(direction);
    
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    // If Socket.IO is available, the navigation should have been handled there
    // This HTTP endpoint is mainly for backup/reliability
    if (res.socket.server.io) {
      console.log('Navigation completed via Socket.IO integration');
    }

    return res.status(200).json({
      success: true,
      currentSlide: result.slide,
      message: `Navigated ${direction} successfully`
    });

  } catch (error) {
    console.error('Error navigating presentation:', error);
    return res.status(500).json({ 
      error: 'Failed to navigate presentation',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}