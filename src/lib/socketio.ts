import { Server as NetServer } from 'http';
import { NextApiResponse } from 'next';
import { Server as SocketIOServer } from 'socket.io';

export type SocketIONextApiResponse = NextApiResponse & {
  socket: {
    server: NetServer & {
      io?: SocketIOServer;
    };
  };
}

// In-memory data stores for polling
export interface PollOption {
  id: number;
  text: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  active: boolean;
  totalVotes: number;
  slideIndex?: number;
}

export interface PresentationSlide {
  id: number;
  content: string;
  type: 'intro' | 'poll' | 'results' | 'content' | 'conclusion';
  title: string;
  poll?: {
    id?: string;
    question: string;
    options: string[];
  };
  resultsFor?: string;
}

// In-memory stores
export let polls: Map<string, Poll> = new Map();
export let connectedClients = new Set<string>();
export let currentPresentation: {
  slides: PresentationSlide[];
  currentSlideIndex: number;
  filename: string;
} | null = null;

// Helper function to set presentation state
export function setCurrentPresentation(presentation: {
  slides: PresentationSlide[];
  currentSlideIndex: number;
  filename: string;
} | null) {
  currentPresentation = presentation;
}

export const initSocketIO = (res: SocketIONextApiResponse): SocketIOServer => {
  if (res.socket.server.io) {
    // Socket.IO server already running
    console.log('Socket.IO server already exists');
    return res.socket.server.io;
  }
  
  // Set up Socket.IO server - allow both transports for debugging
  console.log('Creating new Socket.IO server...');
  const io = new SocketIOServer(res.socket.server, {
    path: '/api/socket',
    transports: ['polling', 'websocket'], // Allow both transports
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    allowEIO3: true, // Allow compatibility with older clients
    upgradeTimeout: 30000, // 30 seconds for upgrade
    pingTimeout: 60000, // 60 seconds ping timeout
    pingInterval: 25000 // 25 seconds ping interval
  });
  console.log('Socket.IO server created');
  res.socket.server.io = io;
  
  // Verify the server is attached
  console.log('Socket.IO engine attached:', !!io.engine);
  console.log('HTTP server listeners:', res.socket.server.listenerCount('request'));
  console.log('Socket.IO listening on path:', io.path());
  
  // Socket event handlers
  io.on('connection', (socket) => {
    try {
      console.log('Client connected:', socket.id);
      
      // Add client to connected clients
      connectedClients.add(socket.id);
      console.log('Added client to set. Total clients:', connectedClients.size);
      
      // Send current state to new client
      socket.emit('client-count', connectedClients.size);
      
      // Send current presentation state
      if (currentPresentation) {
        socket.emit('presentation-loaded', {
          slides: currentPresentation.slides,
          currentSlideIndex: currentPresentation.currentSlideIndex,
          filename: currentPresentation.filename
        });
      }
      
      // Send active polls
      const activePolls = Array.from(polls.values()).filter(poll => poll.active);
      activePolls.forEach(poll => {
        socket.emit('poll-started', poll);
      });
      
    } catch (error) {
      console.error('Error in connection handler:', error);
    }
    
    // Handle voting
    socket.on('vote', (data: { pollId: string; optionId: number }) => {
      try {
        console.log('Received vote from', socket.id, ':', data);
        const poll = polls.get(data.pollId);
        
        if (!poll || !poll.active) {
          socket.emit('vote-error', { message: 'Poll not found or inactive' });
          return;
        }
        
        const option = poll.options.find(opt => opt.id === data.optionId);
        if (!option) {
          socket.emit('vote-error', { message: 'Invalid option' });
          return;
        }
        
        // Increment vote count
        option.votes++;
        poll.totalVotes++;
        
        console.log('Vote recorded. Updated poll:', poll);
        
        // Broadcast updated poll to all clients
        io.emit('vote-update', poll);
        
        // Confirm vote to sender
        socket.emit('vote-confirmed', { pollId: data.pollId, optionId: data.optionId });
        
      } catch (error) {
        console.error('Error in vote handler:', error);
        socket.emit('vote-error', { message: 'Failed to record vote' });
      }
    });
    
    // Handle presentation navigation
    socket.on('navigate-slide', (direction: 'next' | 'previous') => {
      try {
        if (!currentPresentation) {
          socket.emit('navigation-error', { message: 'No presentation loaded' });
          return;
        }
        
        const { slides, currentSlideIndex } = currentPresentation;
        let newIndex = currentSlideIndex;
        
        if (direction === 'next' && currentSlideIndex < slides.length - 1) {
          newIndex = currentSlideIndex + 1;
        } else if (direction === 'previous' && currentSlideIndex > 0) {
          newIndex = currentSlideIndex - 1;
        }
        
        if (newIndex !== currentSlideIndex) {
          currentPresentation.currentSlideIndex = newIndex;
          const currentSlide = slides[newIndex];
          
          // Handle poll auto-activation
          if (currentSlide.type === 'poll' && currentSlide.poll) {
            // First, stop all currently active polls
            const activePolls = Array.from(polls.values()).filter(p => p.active);
            activePolls.forEach(activePoll => {
              activePoll.active = false;
              io.emit('poll-stopped', activePoll);
            });
            
            const pollId = currentSlide.poll.id || `slide-${newIndex}`;
            
            // Check if this poll already exists, if so reactivate it, otherwise create new
            let poll = polls.get(pollId);
            if (poll) {
              poll.active = true;
            } else {
              poll = {
                id: pollId,
                question: currentSlide.poll.question,
                options: currentSlide.poll.options.map((option, index) => ({
                  id: index,
                  text: option,
                  votes: 0
                })),
                active: true,
                totalVotes: 0,
                slideIndex: newIndex
              };
              polls.set(pollId, poll);
            }
            
            io.emit('poll-started', poll);
          }
          
          // Handle results slide - stop associated poll
          if (currentSlide.type === 'results' && currentSlide.resultsFor) {
            const poll = polls.get(currentSlide.resultsFor);
            if (poll && poll.active) {
              poll.active = false;
              io.emit('poll-stopped', poll);
            }
          }
          
          // Broadcast slide change
          io.emit('slide-changed', {
            slideIndex: newIndex,
            currentSlide,
            presentation: currentPresentation
          });
        }
        
      } catch (error) {
        console.error('Error in navigate-slide handler:', error);
        socket.emit('navigation-error', { message: 'Failed to navigate slide' });
      }
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
      try {
        console.log('Client disconnected:', socket.id);
        connectedClients.delete(socket.id);
        console.log('Client removed. Total clients:', connectedClients.size);
        io.emit('client-count', connectedClients.size);
      } catch (error) {
        console.error('Error in disconnect handler:', error);
      }
    });
  });
  
  return io;
};