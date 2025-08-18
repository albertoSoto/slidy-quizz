import { NextApiRequest, NextApiResponse } from 'next';
import { polls } from '@/lib/socketio';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const activePolls = Array.from(polls.values()).filter(poll => poll.active);
    
    return res.status(200).json({ 
      success: true, 
      polls: activePolls,
      count: activePolls.length
    });
    
  } catch (error) {
    console.error('Error fetching active polls:', error);
    return res.status(500).json({ error: 'Failed to fetch active polls' });
  }
}