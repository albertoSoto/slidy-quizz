'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePolling, useSocket } from '@/hooks/useSocket';
import { SessionManager } from '@/lib/sessionManager';

export interface PresentationSlide {
  id: string | number;
  title: string;
  type: 'poll' | 'results' | 'content';
  content: string;
  poll?: {
    id: string;
    question: string;
    options: string[];
  };
  resultsFor?: string;
}

export interface Presentation {
  slides: PresentationSlide[];
  currentSlideIndex: number;
  filename: string;
}

interface NgrokStatus {
  isRunning: boolean;
  url: string | null;
  hasAuthToken: boolean;
}

interface PresenterContextType {
  // UI State
  currentStep: 'password' | 'fileSelect' | 'presenting';
  setCurrentStep: (step: 'password' | 'fileSelect' | 'presenting') => void;
  isFullscreen: boolean;
  setIsFullscreen: (fullscreen: boolean) => void;
  sessionLoading: boolean;
  
  // Presentation State
  presentation: Presentation | null;
  setPresentation: (presentation: Presentation | null) => void;
  currentSlide: PresentationSlide | null;
  setCurrentSlide: (slide: PresentationSlide | null) => void;
  
  // Form State
  availablePresentations: string[];
  selectedFile: string;
  setSelectedFile: (file: string) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  password: string;
  setPassword: (password: string) => void;
  
  // Render State
  renderedSlideHtml: string;
  setRenderedSlideHtml: (html: string) => void;
  
  // Ngrok State
  ngrokStatus: NgrokStatus;
  setNgrokStatus: (status: NgrokStatus) => void;
  ngrokStarting: boolean;
  setNgrokStarting: (starting: boolean) => void;
  
  // Socket State
  socket: unknown;
  isConnected: boolean;
  connectedClients: number;
  activePolls: unknown[];
  
  // Actions
  handlePasswordSubmit: () => Promise<void>;
  loadPresentation: () => Promise<void>;
  handleNavigation: (direction: 'next' | 'previous') => Promise<void>;
  handleSlideChange: (slide: PresentationSlide, slideIndex: number) => Promise<void>;
  renderCurrentSlide: () => Promise<void>;
  checkNgrokStatus: () => Promise<void>;
  startNgrok: () => Promise<void>;
  toggleFullscreen: () => void;
  exitFullscreen: () => void;
  fetchPresentations: () => Promise<void>;
}

const PresenterContext = createContext<PresenterContextType | null>(null);

export const usePresenterContext = () => {
  const context = useContext(PresenterContext);
  if (!context) {
    throw new Error('usePresenterContext must be used within a PresenterProvider');
  }
  return context;
};

export const PresenterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activePolls } = usePolling();
  const { socket, isConnected, connectedClients } = useSocket();
  
  // UI State
  const [currentStep, setCurrentStep] = useState<'password' | 'fileSelect' | 'presenting'>('password');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  
  // Presentation State
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlide, setCurrentSlide] = useState<PresentationSlide | null>(null);
  
  // Form State
  const [availablePresentations, setAvailablePresentations] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState<string>('');
  
  // Render State
  const [renderedSlideHtml, setRenderedSlideHtml] = useState<string>('');
  
  // Ngrok State
  const [ngrokStatus, setNgrokStatus] = useState<NgrokStatus>({
    isRunning: false,
    url: null,
    hasAuthToken: false
  });
  const [ngrokStarting, setNgrokStarting] = useState(false);

  // Initialize session on mount
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const existingSession = SessionManager.getSession();
        if (existingSession) {
          // Validate session with server
          const response = await fetch('/api/auth/validate-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token: existingSession.token,
              password: existingSession.password
            })
          });

          if (response.ok) {
            const data = await response.json();
            if (data.success && data.valid) {
              // Session is valid, skip to file selection
              setPassword(existingSession.password);
              setCurrentStep('fileSelect');
              SessionManager.refreshSession(); // Extend session
            } else {
              SessionManager.clearSession();
            }
          } else {
            SessionManager.clearSession();
          }
        }
      } catch (error) {
        console.error('Error initializing session:', error);
        SessionManager.clearSession();
      } finally {
        setSessionLoading(false);
      }
    };

    initializeSession();
  }, []);

  // Fetch presentations when step changes
  useEffect(() => {
    if (currentStep !== 'password') {
      fetchPresentations();
      checkNgrokStatus();
    }
  }, [currentStep]);

  // Action functions - define before useEffect hooks that reference them
  const renderCurrentSlide = useCallback(async () => {
    if (!presentation || currentSlide === null) {
      console.log('Cannot render slide: no presentation or currentSlide');
      return;
    }

    console.log('🎨 Rendering slide:', {
      index: presentation.currentSlideIndex,
      type: currentSlide.type,
      title: currentSlide.title,
      hasAutoQR: currentSlide.content.includes('{{AUTO_POLL_QR}}')
    });

    try {
      const response = await fetch('/api/presentation/render-slide', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          slideIndex: presentation.currentSlideIndex,
          slide: currentSlide
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Slide rendered successfully:', {
          hasRenderedHtml: !!data.renderedHtml,
          htmlLength: data.renderedHtml?.length,
          containsImg: data.renderedHtml?.includes('<img'),
          renderedHtml: data.renderedHtml
        });
        setRenderedSlideHtml(data.renderedHtml);
        
        setTimeout(() => {
          const images = document.querySelectorAll('img[src*="/api/qr/"]');
          images.forEach(img => {
            const imgElement = img as HTMLImageElement;
            imgElement.addEventListener('load', () => console.log('🖼️ QR Image loaded successfully:', imgElement.src));
            imgElement.addEventListener('error', (e) => console.error('❌ QR Image failed to load:', imgElement.src, e));
          });
        }, 100);
      } else {
        console.error('❌ Failed to render slide:', response.status);
        setRenderedSlideHtml(currentSlide.content.replace(/\n/g, '<br>'));
      }
    } catch (error) {
      console.error('❌ Error rendering slide:', error);
      setRenderedSlideHtml(currentSlide.content.replace(/\n/g, '<br>'));
    }
  }, [presentation, currentSlide]);

  // Keyboard navigation
  const handleKeyPress = useCallback((event: KeyboardEvent) => {
    if (currentStep !== 'presenting' || !presentation) return;
    
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        handleNavigation('previous');
        break;
      case 'ArrowRight':
        event.preventDefault();
        handleNavigation('next');
        break;
      case 'f':
      case 'F':
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault();
          toggleFullscreen();
        }
        break;
      case 'Escape':
        if (isFullscreen) {
          event.preventDefault();
          exitFullscreen();
        }
        break;
    }
  }, [currentStep, presentation, isFullscreen]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  // Socket event listeners
  useEffect(() => {
    if (socket) {
      socket.on('poll-started', (poll: unknown) => {
        console.log('✅ Received poll-started event:', poll);
      });

      socket.on('poll-stopped', (poll: unknown) => {
        console.log('⏹️ Received poll-stopped event:', poll);
      });

      socket.on('poll-error', (error: unknown) => {
        console.error('❌ Poll error from server:', error);
      });

      return () => {
        socket.off('poll-started');
        socket.off('poll-stopped');
        socket.off('poll-error');
      };
    }
  }, [socket]);

  // Render current slide when it changes
  useEffect(() => {
    if (currentSlide && presentation) {
      console.log('🔄 useEffect triggered for slide render:', {
        slideIndex: presentation.currentSlideIndex,
        slideType: currentSlide.type,
        slideTitle: currentSlide.title
      });
      renderCurrentSlide();
    }
  }, [currentSlide, presentation, renderCurrentSlide]);

  // Auto-refresh results slides
  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    
    if (currentSlide && currentSlide.type === 'results') {
      console.log('🔄 Setting up auto-refresh for results slide');
      intervalId = setInterval(() => {
        console.log('🔄 Auto-refreshing results slide');
        renderCurrentSlide();
      }, 2000);
    }
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [currentSlide, renderCurrentSlide]);

  const fetchPresentations = async () => {
    try {
      setAvailablePresentations(['sample-presentation.md']);
    } catch (error) {
      console.error('Error fetching presentations:', error);
    }
  };

  const checkNgrokStatus = async () => {
    try {
      const response = await fetch('/api/ngrok-status');
      if (response.ok) {
        const data = await response.json();
        setNgrokStatus({
          isRunning: data.isRunning,
          url: data.url,
          hasAuthToken: data.hasAuthToken
        });
      }
    } catch (error) {
      console.error('Error checking ngrok status:', error);
    }
  };

  const startNgrok = async () => {
    if (!ngrokStatus.hasAuthToken) {
      alert('NGROK_AUTHTOKEN is required to start ngrok tunnel');
      return;
    }
    
    setNgrokStarting(true);
    try {
      console.log('Starting ngrok tunnel...');
      const response = await fetch('/api/start-ngrok', {
        method: 'POST'
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Ngrok started successfully:', data);
        setNgrokStatus({
          isRunning: true,
          url: data.url,
          hasAuthToken: ngrokStatus.hasAuthToken
        });
        
        if (currentSlide && presentation) {
          console.log('Re-rendering slide with new ngrok URL');
          renderCurrentSlide();
        }
      } else {
        const error = await response.text();
        console.error('Failed to start ngrok:', error);
        alert(`Failed to start ngrok: ${error}`);
      }
    } catch (error) {
      console.error('Error starting ngrok:', error);
      alert(`Error starting ngrok: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setNgrokStarting(false);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!password) {
      alert('Please enter a password');
      return;
    }

    try {
      // Validate password with server
      const response = await fetch('/api/auth/validate-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: 'new-session', // Placeholder for new session
          password
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.valid) {
          // Create and store session
          SessionManager.createSession(password);
          setCurrentStep('fileSelect');
        } else {
          alert('Invalid password');
        }
      } else {
        alert('Authentication failed');
      }
    } catch (error) {
      console.error('Error during authentication:', error);
      alert('Authentication error');
    }
  };

  const loadPresentation = async () => {
    if (!selectedFile) {
      alert('Please select a presentation');
      return;
    }

    setLoading(true);
    try {
      console.log('Loading presentation:', selectedFile);
      const response = await fetch(`/api/presentation/load/${selectedFile}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server response:', response.status, errorText);
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('Presentation loaded successfully:', data);
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to load presentation');
      }

      const loadedPresentation = {
        ...data.presentation,
        currentSlideIndex: 0
      };
      setPresentation(loadedPresentation);
      setCurrentSlide(loadedPresentation.slides[0]);
      setCurrentStep('presenting');
      
      const firstSlide = loadedPresentation.slides[0];
      if (firstSlide) {
        console.log('First slide loaded:', { type: firstSlide.type, title: firstSlide.title });
        await handleSlideChange(firstSlide, 0);
      }
      
    } catch (error) {
      console.error('Error loading presentation:', error);
      alert(`Failed to load presentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setCurrentStep('password');
    } finally {
      setLoading(false);
    }
  };

  const handleSlideChange = useCallback(async (slide: PresentationSlide, slideIndex: number) => {
    console.log('handleSlideChange called:', { 
      slideType: slide.type, 
      slideIndex, 
      hasSocket: !!socket, 
      socketConnected: socket?.connected,
      isConnected 
    });
    
    if (!socket) {
      console.error('No socket connection available');
      return;
    }

    if (!socket.connected) {
      console.error('Socket is not connected');
      return;
    }

    try {
      if (slide.type === 'poll' && slide.poll) {
        console.log('Starting poll:', {
          id: slide.poll.id,
          question: slide.poll.question,
          optionsCount: slide.poll.options.length
        });
        
        socket.emit('start-poll', {
          id: slide.poll.id,
          question: slide.poll.question,
          options: slide.poll.options,
          slideIndex
        });
        
        console.log('start-poll event emitted');
      }
      
      if (slide.type === 'results' && slide.resultsFor) {
        console.log('Stopping poll:', slide.resultsFor);
        socket.emit('stop-poll', { pollId: slide.resultsFor });
        console.log('stop-poll event emitted');
      }
    } catch (error) {
      console.error('Error handling slide change:', error);
    }
  }, [socket, isConnected]);

  const handleNavigation = useCallback(async (direction: 'next' | 'previous') => {
    if (!presentation) {
      console.error('No presentation loaded');
      return;
    }

    const currentIndex = presentation.currentSlideIndex;
    let newIndex = currentIndex;

    if (direction === 'next' && currentIndex < presentation.slides.length - 1) {
      newIndex = currentIndex + 1;
    } else if (direction === 'previous' && currentIndex > 0) {
      newIndex = currentIndex - 1;
    }

    console.log('Navigation:', { direction, currentIndex, newIndex, totalSlides: presentation.slides.length });

    if (newIndex !== currentIndex) {
      const updatedPresentation = {
        ...presentation,
        currentSlideIndex: newIndex
      };
      
      const newSlide = presentation.slides[newIndex];
      console.log('Navigating to slide:', { index: newIndex, type: newSlide.type, title: newSlide.title });
      
      setPresentation(updatedPresentation);
      setCurrentSlide(newSlide);
      
      await handleSlideChange(newSlide, newIndex);
    }
  }, [presentation, handleSlideChange]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((error) => {
        console.error('Error entering fullscreen:', error);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((error) => {
        console.error('Error exiting fullscreen:', error);
      });
    }
  };

  const exitFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((error) => {
        console.error('Error exiting fullscreen:', error);
      });
    }
  };

  const contextValue: PresenterContextType = {
    // State
    currentStep,
    setCurrentStep,
    isFullscreen,
    setIsFullscreen,
    sessionLoading,
    presentation,
    setPresentation,
    currentSlide,
    setCurrentSlide,
    availablePresentations,
    selectedFile,
    setSelectedFile,
    loading,
    setLoading,
    password,
    setPassword,
    renderedSlideHtml,
    setRenderedSlideHtml,
    ngrokStatus,
    setNgrokStatus,
    ngrokStarting,
    setNgrokStarting,
    socket,
    isConnected,
    connectedClients,
    activePolls,
    
    // Actions
    handlePasswordSubmit,
    loadPresentation,
    handleNavigation,
    handleSlideChange,
    renderCurrentSlide,
    checkNgrokStatus,
    startNgrok,
    toggleFullscreen,
    exitFullscreen,
    fetchPresentations,
  };

  return (
    <PresenterContext.Provider value={contextValue}>
      {children}
    </PresenterContext.Provider>
  );
};