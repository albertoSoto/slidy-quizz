'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePolling, useSocket } from '@/hooks/useSocket';

interface PresentationSlide {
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

interface Presentation {
  slides: PresentationSlide[];
  currentSlideIndex: number;
  filename: string;
}

export default function PresenterView() {
  const { activePolls } = usePolling();
  const { socket, isConnected, connectedClients } = useSocket();
  
  // UI State
  const [currentStep, setCurrentStep] = useState<'password' | 'fileSelect' | 'presenting'>('password');
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Local presentation state (not managed by WebSocket)
  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [currentSlide, setCurrentSlide] = useState<PresentationSlide | null>(null);
  
  const [availablePresentations, setAvailablePresentations] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState<string>('');
  const [renderedSlideHtml, setRenderedSlideHtml] = useState<string>('');
  const [ngrokStatus, setNgrokStatus] = useState<{
    isRunning: boolean;
    url: string | null;
    hasAuthToken: boolean;
  }>({ isRunning: false, url: null, hasAuthToken: false });
  const [ngrokStarting, setNgrokStarting] = useState(false);

  useEffect(() => {
    // Fetch available presentations only after password step
    if (currentStep !== 'password') {
      fetchPresentations();
      // Check ngrok status
      checkNgrokStatus();
    }
  }, [currentStep]);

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

  // Fullscreen functionality
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  const exitFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  useEffect(() => {
    // Listen for poll events to debug
    if (socket) {
      socket.on('poll-started', (poll) => {
        console.log('✅ Received poll-started event:', poll);
      });

      socket.on('poll-stopped', (poll) => {
        console.log('⏹️ Received poll-stopped event:', poll);
      });

      socket.on('poll-error', (error) => {
        console.error('❌ Poll error from server:', error);
      });

      return () => {
        socket.off('poll-started');
        socket.off('poll-stopped');
        socket.off('poll-error');
      };
    }
  }, [socket]);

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
        
        // Re-render current slide with new ngrok URL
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

  useEffect(() => {
    // Render current slide when it changes
    if (currentSlide && presentation) {
      console.log('🔄 useEffect triggered for slide render:', {
        slideIndex: presentation.currentSlideIndex,
        slideType: currentSlide.type,
        slideTitle: currentSlide.title
      });
      renderCurrentSlide();
    }
  }, [currentSlide, presentation]);

  // Auto-refresh results slides every 2 seconds to show live vote updates
  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    
    if (currentSlide && currentSlide.type === 'results') {
      console.log('🔄 Setting up auto-refresh for results slide');
      intervalId = setInterval(() => {
        console.log('🔄 Auto-refreshing results slide');
        renderCurrentSlide();
      }, 2000); // Refresh every 2 seconds
    }
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [currentSlide]);

  const renderCurrentSlide = async () => {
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
        
        // Add image load/error listeners after setting HTML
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
  };

  const fetchPresentations = async () => {
    try {
      // For now, we'll use a hardcoded list. In a real implementation,
      // you'd want an API endpoint to list available presentation files
      setAvailablePresentations(['sample-presentation.md']);
    } catch (error) {
      console.error('Error fetching presentations:', error);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!password) {
      alert('Please enter a password');
      return;
    }
    setCurrentStep('fileSelect');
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

      // Set local presentation state
      const loadedPresentation = {
        ...data.presentation,
        currentSlideIndex: 0
      };
      setPresentation(loadedPresentation);
      setCurrentSlide(loadedPresentation.slides[0]);
      setCurrentStep('presenting');
      
      // Check if the first slide is a poll slide and activate it
      const firstSlide = loadedPresentation.slides[0];
      if (firstSlide) {
        console.log('First slide loaded:', { type: firstSlide.type, title: firstSlide.title });
        await handleSlideChange(firstSlide, 0);
      }
      
    } catch (error) {
      console.error('Error loading presentation:', error);
      alert(`Failed to load presentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setCurrentStep('password'); // Go back to password step on error
    } finally {
      setLoading(false);
    }
  };

  const handleNavigation = async (direction: 'next' | 'previous') => {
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
      // Update local presentation state
      const updatedPresentation = {
        ...presentation,
        currentSlideIndex: newIndex
      };
      
      const newSlide = presentation.slides[newIndex];
      console.log('Navigating to slide:', { index: newIndex, type: newSlide.type, title: newSlide.title });
      
      // Update local state
      setPresentation(updatedPresentation);
      setCurrentSlide(newSlide);
      
      // Handle poll management via WebSocket when slide changes
      await handleSlideChange(newSlide, newIndex);
    }
  };

  const handleSlideChange = async (slide: PresentationSlide, slideIndex: number) => {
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
      // If this is a poll slide, start the poll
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
      
      // If this is a results slide, stop the associated poll
      if (slide.type === 'results' && slide.resultsFor) {
        console.log('Stopping poll:', slide.resultsFor);
        socket.emit('stop-poll', { pollId: slide.resultsFor });
        console.log('stop-poll event emitted');
      }
    } catch (error) {
      console.error('Error handling slide change:', error);
    }
  };

  // Password Step
  if (currentStep === 'password') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-xl w-full max-w-md">
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold mb-2">Presenter Access</h1>
            <p className="text-gray-600 dark:text-gray-300">Enter password to access presentation mode</p>
          </div>
          
          <div className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
              placeholder="Enter password"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-lg"
              autoFocus
            />
            <button
              onClick={handlePasswordSubmit}
              disabled={!password}
              className="w-full px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg font-medium"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  // File Selection Step
  if (currentStep === 'fileSelect') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-xl w-full max-w-md">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-2">Select Presentation</h1>
            <p className="text-gray-600 dark:text-gray-300">Choose a presentation file to load</p>
          </div>
          
          <div className="space-y-4">
            <select
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-lg"
              autoFocus
            >
              <option value="">Choose a presentation...</option>
              {availablePresentations.map((file) => (
                <option key={file} value={file}>
                  {file}
                </option>
              ))}
            </select>
            
            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep('password')}
                className="px-4 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Back
              </button>
              <button
                onClick={loadPresentation}
                disabled={!selectedFile || loading}
                className="flex-1 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {loading ? 'Loading...' : 'Start Presentation'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Presentation View
  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-50' : 'h-screen'} bg-gray-900 text-white flex overflow-hidden`}>
      {/* Main Slide Area */}
      <div className="flex-1 flex flex-col p-2 min-h-0">
        {/* Header Bar */}
        <div className="flex items-center justify-between p-2 bg-gray-800 rounded-lg mb-2 flex-shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-bold">Presenter Mode</h1>
            <span className="text-sm text-gray-300">
              Slide {(presentation?.currentSlideIndex ?? 0) + 1} of {presentation?.slides.length ?? 0}
            </span>
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              currentSlide?.type === 'poll' 
                ? 'bg-green-600 text-white'
                : currentSlide?.type === 'results'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-600 text-white'
            }`}>
              {currentSlide?.type}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={toggleFullscreen}
              className="px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors text-sm"
              title="Toggle Fullscreen (Ctrl/Cmd + F)"
            >
              {isFullscreen ? '⛶' : '⛶'}
            </button>
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
              <span className="text-xs">{connectedClients} viewers</span>
            </div>
          </div>
        </div>

        {/* Main Slide Display */}
        <div className="flex-1 bg-white rounded-lg overflow-hidden min-h-0">
          {currentSlide ? (
            <div className="h-full flex flex-col">
              <div className="p-4 border-b bg-gray-50 flex-shrink-0">
                <h2 className="text-2xl font-bold text-gray-900">{currentSlide.title}</h2>
              </div>
              <div className="flex-1 p-6 overflow-auto min-h-0">
                <div className="prose prose-lg max-w-none text-gray-900">
                  {renderedSlideHtml ? (
                    <div dangerouslySetInnerHTML={{ __html: renderedSlideHtml }} />
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: currentSlide.content.replace(/\n/g, '<br>') }} />
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              <div className="text-center">
                <div className="text-6xl mb-4">📊</div>
                <p className="text-xl">No slide loaded</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between p-2 bg-gray-800 rounded-lg mt-2 flex-shrink-0">
          <button
            onClick={() => handleNavigation('previous')}
            disabled={!presentation || presentation.currentSlideIndex === 0}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            ← Previous
          </button>
          
          <div className="text-sm text-gray-300 text-center">
            Use ← → arrow keys to navigate • Ctrl/Cmd + F for fullscreen • Esc to exit fullscreen
          </div>
          
          <button
            onClick={() => handleNavigation('next')}
            disabled={!presentation || presentation.currentSlideIndex >= presentation.slides.length - 1}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 bg-gray-800 p-2 flex flex-col gap-2 min-h-0">
        {/* Connection Status */}
        <div className="bg-gray-700 rounded-lg p-3 flex-shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Status</span>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${ngrokStatus.isRunning ? 'bg-green-400' : 'bg-yellow-400'}`}></div>
              <span className="text-xs">{ngrokStatus.isRunning ? 'Public' : 'Local'}</span>
              {!ngrokStatus.isRunning && ngrokStatus.hasAuthToken && (
                <button
                  onClick={startNgrok}
                  disabled={ngrokStarting}
                  className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-500 disabled:bg-gray-500 transition-colors"
                >
                  {ngrokStarting ? 'Starting...' : 'Start'}
                </button>
              )}
            </div>
          </div>
          {ngrokStatus.url && (
            <div className="text-xs text-gray-300 break-all">
              Voting: {ngrokStatus.url}
            </div>
          )}
        </div>

        {/* QR Code for Current Poll */}
        {currentSlide?.type === 'poll' && currentSlide.poll && ngrokStatus.url && (
          <div className="bg-gray-700 rounded-lg p-4 flex-shrink-0">
            <h3 className="text-sm font-medium mb-3">QR Code</h3>
            <div className="text-center">
              <img 
                src={`http://localhost:${process.env.PORT || '3000'}/api/qr/${currentSlide.poll.id}?url=${Buffer.from(ngrokStatus.url).toString('base64')}`}
                alt={`QR Code for ${currentSlide.poll.id}`}
                className="w-48 h-48 mx-auto bg-white rounded-lg shadow-lg"
              />
              <p className="text-sm text-gray-300 mt-2 font-medium">{currentSlide.poll.question}</p>
            </div>
          </div>
        )}

        {/* Active Polls */}
        <div className="bg-gray-700 rounded-lg p-3 flex-1 min-h-0 flex flex-col">
          <h3 className="text-sm font-medium mb-2 flex-shrink-0">Active Polls</h3>
          <div className="flex-1 min-h-0 overflow-hidden">
            {activePolls.length > 0 ? (
              <div className="h-full overflow-y-auto space-y-2 pr-1" style={{
                scrollbarWidth: 'thin',
                scrollbarColor: '#4B5563 #374151'
              }}>
                <style jsx>{`
                  .h-full::-webkit-scrollbar {
                    width: 6px;
                  }
                  .h-full::-webkit-scrollbar-track {
                    background: #374151;
                    border-radius: 3px;
                  }
                  .h-full::-webkit-scrollbar-thumb {
                    background: #4B5563;
                    border-radius: 3px;
                  }
                  .h-full::-webkit-scrollbar-thumb:hover {
                    background: #6B7280;
                  }
                `}</style>
                {activePolls.map((poll) => (
                  <div key={poll.id} className="bg-gray-600 rounded p-2">
                    <div className="text-xs font-medium mb-1 truncate">{poll.question}</div>
                    <div className="text-xs text-gray-300 mb-2">{poll.totalVotes} votes</div>
                    <div className="space-y-1">
                      {poll.options.slice(0, 3).map((option) => {
                        const percentage = poll.totalVotes > 0 ? (option.votes / poll.totalVotes) * 100 : 0;
                        return (
                          <div key={option.id} className="flex items-center gap-1 text-xs">
                            <div className="w-8 bg-gray-500 rounded-full h-1">
                              <div className="bg-blue-400 h-1 rounded-full" style={{ width: `${percentage}%` }} />
                            </div>
                            <span className="flex-1 truncate">{option.text}</span>
                            <span className="text-gray-300">{option.votes}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-400 text-center py-8">No active polls</div>
            )}
          </div>
        </div>

        {/* Slide Overview */}
        <div className="bg-gray-700 rounded-lg p-3 h-64 flex-shrink-0 flex flex-col">
          <h3 className="text-sm font-medium mb-2 flex-shrink-0">Slides</h3>
          <div className="flex-1 min-h-0 overflow-hidden">
            <div className="h-full overflow-y-auto space-y-1 pr-1" style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#4B5563 #374151'
            }}>
              <style jsx>{`
                .h-full::-webkit-scrollbar {
                  width: 6px;
                }
                .h-full::-webkit-scrollbar-track {
                  background: #374151;
                  border-radius: 3px;
                }
                .h-full::-webkit-scrollbar-thumb {
                  background: #4B5563;
                  border-radius: 3px;
                }
                .h-full::-webkit-scrollbar-thumb:hover {
                  background: #6B7280;
                }
              `}</style>
              {presentation?.slides.map((slide: PresentationSlide, index: number) => (
                <div
                  key={slide.id}
                  className={`p-2 rounded text-xs cursor-pointer transition-colors ${
                    index === presentation.currentSlideIndex
                      ? 'bg-blue-600'
                      : 'bg-gray-600 hover:bg-gray-500'
                  }`}
                  onClick={() => {
                    // Quick slide navigation
                    const updatedPresentation = { ...presentation, currentSlideIndex: index };
                    setPresentation(updatedPresentation);
                    setCurrentSlide(slide);
                    handleSlideChange(slide, index);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate">{index + 1}. {slide.title}</span>
                    <span className={`px-1 rounded text-xs ${
                      slide.type === 'poll' ? 'bg-green-500' : slide.type === 'results' ? 'bg-blue-500' : 'bg-gray-500'
                    }`}>
                      {slide.type[0].toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}