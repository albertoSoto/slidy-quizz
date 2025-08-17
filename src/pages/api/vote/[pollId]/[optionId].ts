import { NextApiRequest, NextApiResponse } from 'next';
import { PollingService } from '@/lib/polling';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const { pollId, optionId } = req.query;
    
    if (!pollId || !optionId) {
      return res.status(400).json({ error: 'Missing pollId or optionId' });
    }
    
    const result = PollingService.vote(
      pollId as string, 
      parseInt(optionId as string, 10)
    );
    
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }
    
    return res.status(200).json({ 
      success: true, 
      poll: result.poll,
      message: 'Vote recorded successfully'
    });
    
  } catch (error) {
    console.error('Error recording vote:', error);
    return res.status(500).json({ error: 'Failed to record vote' });
  }
}