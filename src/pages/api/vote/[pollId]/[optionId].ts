import { NextApiRequest, NextApiResponse } from 'next';
import { polls } from '@/lib/socketio';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  
  try {
    const { pollId, optionId } = req.query;
    
    if (!pollId || !optionId) {
      return res.status(400).json({ error: 'Missing pollId or optionId' });
    }
    
    const poll = polls.get(pollId as string);
    
    if (!poll) {
      return res.status(404).json({ error: 'Poll not found' });
    }
    
    if (!poll.active) {
      return res.status(400).json({ error: 'Poll is not active' });
    }
    
    const option = poll.options.find(opt => opt.id === parseInt(optionId as string, 10));
    if (!option) {
      return res.status(400).json({ error: 'Invalid option' });
    }
    
    // Record the vote
    option.votes++;
    poll.totalVotes++;
    
    // Broadcast the update via Socket.IO if available
    const socketRes = res as unknown as { socket?: { server?: { io?: { emit: (event: string, data: unknown) => void } } } };
    if (socketRes.socket?.server?.io) {
      socketRes.socket.server.io.emit('vote-update', poll);
    }
    
    return res.status(200).json({ 
      success: true, 
      poll: poll,
      message: 'Vote recorded successfully'
    });
    
  } catch (error) {
    console.error('Error recording vote:', error);
    return res.status(500).json({ error: 'Failed to record vote' });
  }
}