import { Poll, PollOption, polls } from './socketio';

export class PollingService {
  static createPoll(id: string, question: string, options: string[], slideIndex?: number): Poll {
    const poll: Poll = {
      id,
      question,
      options: options.map((option, index) => ({
        id: index,
        text: option,
        votes: 0
      })),
      active: true,
      totalVotes: 0,
      slideIndex
    };
    
    polls.set(id, poll);
    return poll;
  }
  
  static getPoll(id: string): Poll | undefined {
    return polls.get(id);
  }
  
  static getAllPolls(): Poll[] {
    return Array.from(polls.values());
  }
  
  static getActivePolls(): Poll[] {
    return Array.from(polls.values()).filter(poll => poll.active);
  }
  
  static stopPoll(id: string): Poll | undefined {
    const poll = polls.get(id);
    if (poll) {
      poll.active = false;
    }
    return poll;
  }
  
  static deletePoll(id: string): boolean {
    return polls.delete(id);
  }
  
  static vote(pollId: string, optionId: number): { success: boolean; poll?: Poll; error?: string } {
    const poll = polls.get(pollId);
    
    if (!poll) {
      return { success: false, error: 'Poll not found' };
    }
    
    if (!poll.active) {
      return { success: false, error: 'Poll is not active' };
    }
    
    const option = poll.options.find(opt => opt.id === optionId);
    if (!option) {
      return { success: false, error: 'Invalid option' };
    }
    
    option.votes++;
    poll.totalVotes++;
    
    return { success: true, poll };
  }
  
  static clearAllPolls(): void {
    polls.clear();
  }
}