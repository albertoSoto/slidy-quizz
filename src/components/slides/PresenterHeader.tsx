'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const PresenterHeader: React.FC = () => {
  const { 
    presentation, 
    currentSlide, 
    isFullscreen, 
    toggleFullscreen, 
    isConnected, 
    connectedClients 
  } = usePresenterContext();

  return (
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
  );
};