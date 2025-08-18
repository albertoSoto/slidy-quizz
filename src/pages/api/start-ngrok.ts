import { NextApiRequest, NextApiResponse } from 'next';
import { NgrokService } from '@/lib/ngrok';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const port = process.env.PORT || 3000;
    console.log('Starting ngrok via API...');
    const url = await NgrokService.start(Number(port));
    
    return res.status(200).json({ 
      success: true,
      url,
      isRunning: NgrokService.isRunning(),
      message: 'ngrok started successfully'
    });
    
  } catch (error) {
    console.error('Error starting ngrok:', error);
    return res.status(500).json({ 
      error: 'Failed to start ngrok',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}