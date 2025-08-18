import { NextApiRequest, NextApiResponse } from 'next';
import { NgrokService } from '@/lib/ngrok';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const url = NgrokService.getUrl();
  const isRunning = NgrokService.isRunning();
  const envUrl = process.env.NGROK_URL;
  
  return res.status(200).json({
    ngrokServiceUrl: url,
    isRunning,
    envUrl,
    hasAuthToken: !!process.env.NGROK_AUTHTOKEN
  });
}