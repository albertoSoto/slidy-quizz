import { NextApiRequest, NextApiResponse } from 'next';
import { promises as fs } from 'fs';
import path from 'path';
import { PresentationService } from '@/lib/presentation';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { filename } = req.query;
    const { password } = req.body;
    
    if (!filename || typeof filename !== 'string') {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    // Simple password check (in production, use proper authentication)
    const PRESENTER_PASSWORD = process.env.PRESENTER_PASSWORD || 'presenter123';
    if (!password || password !== PRESENTER_PASSWORD) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Construct path to polls directory
    const pollsDir = path.join(process.cwd(), 'polls');
    const filePath = path.join(pollsDir, filename);

    // Security check - ensure file is within polls directory
    if (!filePath.startsWith(pollsDir)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ error: 'Presentation file not found' });
    }

    // Read and parse the presentation file
    const content = await fs.readFile(filePath, 'utf-8');
    const parsed = await PresentationService.loadPresentation(filename, content);

    // Broadcast to all connected clients via Socket.IO
    const socketRes = res as unknown as { socket?: { server?: { io?: { emit: (event: string, data: unknown) => void } } } };
    if (socketRes.socket?.server?.io) {
      socketRes.socket.server.io.emit('presentation-loaded', {
        slides: parsed.slides,
        currentSlideIndex: 0,
        filename: filename
      });
    }

    return res.status(200).json({
      success: true,
      presentation: parsed,
      filename,
      currentSlideIndex: 0
    });

  } catch (error) {
    console.error('Error loading presentation:', error);
    return res.status(500).json({ 
      error: 'Failed to load presentation',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}