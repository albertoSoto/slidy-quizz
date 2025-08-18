'use client';

import { useState, useEffect } from 'react';
import { usePolling, useSocket } from '@/hooks/useSocket';

export default function PresenterView() {
  const { activePolls } = usePolling();
  const { socket, isConnected, connectedClients } = useSocket();
  
  // Local presentation state (not managed by WebSocket)
  const [presentation, setPresentation] = useState<any>(null);
  const [currentSlide, setCurrentSlide] = useState<any>(null);
  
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
    // Fetch available presentations
    fetchPresentations();
    // Check ngrok status
    checkNgrokStatus();
  }, []);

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
            img.addEventListener('load', () => console.log('🖼️ QR Image loaded successfully:', img.src));
            img.addEventListener('error', (e) => console.error('❌ QR Image failed to load:', img.src, e));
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

  const loadPresentation = async () => {
    if (!selectedFile || !password) {
      alert('Please select a presentation and enter the password');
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
      
      // Check if the first slide is a poll slide and activate it
      const firstSlide = loadedPresentation.slides[0];
      if (firstSlide) {
        console.log('First slide loaded:', { type: firstSlide.type, title: firstSlide.title });
        await handleSlideChange(firstSlide, 0);
      }
      
    } catch (error) {
      console.error('Error loading presentation:', error);
      alert(`Failed to load presentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

  const handleSlideChange = async (slide: any, slideIndex: number) => {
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

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Presentation Controls */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold">Presenter View</h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  <span className="text-sm">
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${ngrokStatus.isRunning ? 'bg-green-400' : 'bg-yellow-400'}`}></div>
                  <span className="text-sm">
                    {ngrokStatus.isRunning ? 'Public Access' : 'Local Only'}
                  </span>
                  {!ngrokStatus.isRunning && ngrokStatus.hasAuthToken && (
                    <button
                      onClick={startNgrok}
                      disabled={ngrokStarting}
                      className="ml-2 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                    >
                      {ngrokStarting ? 'Starting...' : 'Start Tunnel'}
                    </button>
                  )}
                </div>
                <span className="text-sm text-gray-500">
                  {connectedClients} viewers
                </span>
              </div>
            </div>

            {/* Voting Access Info */}
            {ngrokStatus.url && (
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Voting Access</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                  Share this URL for voting: <span className="font-mono bg-white dark:bg-gray-800 px-2 py-1 rounded">{ngrokStatus.url}</span>
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  QR codes will automatically use this public URL when polls are active.
                </p>
              </div>
            )}

            {/* Presentation Loader */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">
                Select Presentation
              </label>
              <div className="space-y-3">
                <select
                  value={selectedFile}
                  onChange={(e) => setSelectedFile(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Choose a presentation...</option>
                  {availablePresentations.map((file) => (
                    <option key={file} value={file}>
                      {file}
                    </option>
                  ))}
                </select>
                <div className="flex gap-3">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                  <button
                    onClick={loadPresentation}
                    disabled={!selectedFile || !password || loading}
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Loading...' : 'Load'}
                  </button>
                </div>
              </div>
            </div>

            {/* Current Slide Display */}
            {currentSlide ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">
                    Slide {(presentation?.currentSlideIndex ?? 0) + 1} of {presentation?.slides.length ?? 0}
                  </h2>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    currentSlide.type === 'poll' 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      : currentSlide.type === 'results'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                  }`}>
                    {currentSlide.type}
                  </span>
                </div>

                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6 mb-4">
                  <h3 className="text-xl font-bold mb-4">{currentSlide.title}</h3>
                  <div className="prose dark:prose-invert max-w-none">
                    {renderedSlideHtml ? (
                      <div 
                        dangerouslySetInnerHTML={{ __html: renderedSlideHtml }}
                        onLoad={(e) => console.log('Content loaded:', e)}
                        onError={(e) => console.error('Content error:', e)}
                      />
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: currentSlide.content.replace(/\n/g, '<br>') }} />
                    )}
                  </div>
                </div>

                {/* Navigation Controls */}
                <div className="flex justify-between">
                  <button
                    onClick={() => handleNavigation('previous')}
                    disabled={!presentation || presentation.currentSlideIndex === 0}
                    className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => handleNavigation('next')}
                    disabled={!presentation || presentation.currentSlideIndex >= presentation.slides.length - 1}
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    Next →
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <div className="text-4xl mb-4">📊</div>
                <p>No presentation loaded</p>
                <p className="text-sm mt-2">Select and load a presentation to get started</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - Live Poll Status */}
        <div className="space-y-6">
          {/* Active Polls */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-bold mb-4">Active Polls</h3>
            
            {activePolls.length > 0 ? (
              <div className="space-y-4">
                {activePolls.map((poll) => (
                  <div key={poll.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="font-medium mb-2">{poll.question}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                      {poll.totalVotes} total votes
                    </div>
                    <div className="text-xs text-gray-500 mb-3">
                      QR Code: {ngrokStatus.url || 'http://localhost:3000'}/api/qr/{poll.id}
                    </div>
                    
                    <div className="space-y-2">
                      {poll.options.map((option) => {
                        const percentage = poll.totalVotes > 0 
                          ? (option.votes / poll.totalVotes) * 100 
                          : 0;
                        
                        return (
                          <div key={option.id} className="flex items-center justify-between text-sm">
                            <span className="truncate mr-2">{option.text}</span>
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div
                                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="font-medium">{option.votes}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div className="text-2xl mb-2">📊</div>
                <p className="text-sm">No active polls</p>
              </div>
            )}
          </div>

          {/* Slide Overview */}
          {presentation && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6">
              <h3 className="text-lg font-bold mb-4">Slides Overview</h3>
              
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {presentation.slides.map((slide, index) => (
                  <div
                    key={slide.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      index === presentation.currentSlideIndex
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{slide.title}</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        slide.type === 'poll' 
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                          : slide.type === 'results'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {slide.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}