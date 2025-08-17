'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Poll, PresentationSlide } from '@/lib/socketio';

interface UseSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  connectedClients: number;
}

export function useSocket(): UseSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [connectedClients, setConnectedClients] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    console.log('Initializing Socket.IO connection...');
    const socket = io({
      path: '/api/socket',
      transports: ['polling', 'websocket'],
      forceNew: true,
      reconnectionAttempts: 5,
      timeout: 20000,
      autoConnect: true
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      setIsConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.log('Disconnected from WebSocket server:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });

    socket.on('client-count', (count: number) => {
      setConnectedClients(count);
    });

    return () => {
      socket.disconnect();
    };
  }, [isMounted]);

  return {
    socket: socketRef.current,
    isConnected,
    connectedClients
  };
}

export function usePolling() {
  const { socket } = useSocket();
  const [activePolls, setActivePolls] = useState<Poll[]>([]);
  const [currentPoll, setCurrentPoll] = useState<Poll | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('poll-started', (poll: Poll) => {
      console.log('Poll started:', poll);
      setActivePolls(prev => [...prev.filter(p => p.id !== poll.id), poll]);
      setCurrentPoll(poll);
    });

    socket.on('vote-update', (poll: Poll) => {
      console.log('Vote update:', poll);
      setActivePolls(prev => prev.map(p => p.id === poll.id ? poll : p));
      if (currentPoll?.id === poll.id) {
        setCurrentPoll(poll);
      }
    });

    socket.on('poll-stopped', (poll: Poll) => {
      console.log('Poll stopped:', poll);
      setActivePolls(prev => prev.filter(p => p.id !== poll.id));
      if (currentPoll?.id === poll.id) {
        setCurrentPoll(poll);
      }
    });

    return () => {
      socket.off('poll-started');
      socket.off('vote-update');
      socket.off('poll-stopped');
    };
  }, [socket, currentPoll]);

  const vote = (pollId: string, optionId: number) => {
    if (socket) {
      socket.emit('vote', { pollId, optionId });
    }
  };

  return {
    activePolls,
    currentPoll,
    vote
  };
}

export function usePresentation() {
  const { socket } = useSocket();
  const [presentation, setPresentation] = useState<{
    slides: PresentationSlide[];
    currentSlideIndex: number;
    filename: string;
  } | null>(null);
  const [currentSlide, setCurrentSlide] = useState<PresentationSlide | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('presentation-loaded', (data) => {
      console.log('Presentation loaded:', data);
      setPresentation(data);
      setCurrentSlide(data.slides[data.currentSlideIndex]);
    });

    socket.on('slide-changed', (data) => {
      console.log('Slide changed:', data);
      setPresentation(prev => prev ? {
        ...prev,
        currentSlideIndex: data.slideIndex
      } : null);
      setCurrentSlide(data.currentSlide);
    });

    return () => {
      socket.off('presentation-loaded');
      socket.off('slide-changed');
    };
  }, [socket]);

  const navigateSlide = (direction: 'next' | 'previous') => {
    if (socket) {
      socket.emit('navigate-slide', direction);
    }
  };

  return {
    presentation,
    currentSlide,
    navigateSlide
  };
}