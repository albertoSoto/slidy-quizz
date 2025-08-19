'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const NavigationControls: React.FC = () => {
  const { presentation, handleNavigation } = usePresenterContext();

  return (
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
  );
};