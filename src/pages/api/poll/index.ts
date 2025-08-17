import { NextApiRequest, NextApiResponse } from 'next';
import { PollingService } from '@/lib/polling';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    try {
      const { id, question, options, slideIndex } = req.body;
      
      if (!id || !question || !options || !Array.isArray(options)) {
        return res.status(400).json({ error: 'Missing required fields: id, question, options' });
      }
      
      const poll = PollingService.createPoll(id, question, options, slideIndex);
      
      return res.status(201).json({ success: true, poll });
    } catch (error) {
      console.error('Error creating poll:', error);
      return res.status(500).json({ error: 'Failed to create poll' });
    }
  }
  
  if (req.method === 'GET') {
    try {
      const polls = PollingService.getAllPolls();
      return res.status(200).json({ polls });
    } catch (error) {
      console.error('Error fetching polls:', error);
      return res.status(500).json({ error: 'Failed to fetch polls' });
    }
  }
  
  return res.status(405).json({ error: 'Method not allowed' });
}