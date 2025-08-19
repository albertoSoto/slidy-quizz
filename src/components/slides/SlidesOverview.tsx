'use client';

import React from 'react';
import { usePresenterContext, type PresentationSlide } from './PresenterContext';

export const SlidesOverview: React.FC = () => {
  const { 
    presentation, 
    setPresentation, 
    setCurrentSlide, 
    handleSlideChange 
  } = usePresenterContext();

  const handleSlideClick = (slide: PresentationSlide, index: number) => {
    if (!presentation) return;
    
    const updatedPresentation = { ...presentation, currentSlideIndex: index };
    setPresentation(updatedPresentation);
    setCurrentSlide(slide);
    handleSlideChange(slide, index);
  };

  return (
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
              onClick={() => handleSlideClick(slide, index)}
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
  );
};