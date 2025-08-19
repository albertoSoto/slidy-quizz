'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const SlideDisplay: React.FC = () => {
  const { currentSlide, renderedSlideHtml } = usePresenterContext();

  return (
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
  );
};