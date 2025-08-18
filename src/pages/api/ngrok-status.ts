import { NextApiRequest, NextApiResponse } from 'next';
import { NgrokService } from '@/lib/ngrok';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const isRunning = NgrokService.isRunning();
    const url = NgrokService.getUrl();
    
    if (!isRunning && process.env.NGROK_AUTHTOKEN) {
      // Try to start ngrok if it's not running but we have an auth token
      console.log('Attempting to start ngrok...');
      const startedUrl = await NgrokService.start();
      
      return res.status(200).json({ 
        success: true,
        isRunning: true,
        url: startedUrl,
        status: 'started'
      });
    }
    
    return res.status(200).json({ 
      success: true,
      isRunning,
      url,
      status: isRunning ? 'running' : 'not_running',
      hasAuthToken: !!process.env.NGROK_AUTHTOKEN
    });
    
  } catch (error) {
    console.error('Error checking ngrok status:', error);
    return res.status(500).json({ 
      error: 'Failed to check ngrok status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}