'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';
import { PresenterHeader } from './PresenterHeader';
import { SlideDisplay } from './SlideDisplay';
import { NavigationControls } from './NavigationControls';
import { PresenterSidebar } from './PresenterSidebar';

export const MainPresentationView: React.FC = () => {
  const { isFullscreen } = usePresenterContext();

  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-50' : 'h-screen'} bg-gray-900 text-white flex overflow-hidden`}>
      {/* Main Slide Area */}
      <div className="flex-1 flex flex-col p-2 min-h-0">
        <PresenterHeader />
        <SlideDisplay />
        <NavigationControls />
      </div>

      {/* Right Sidebar */}
      <PresenterSidebar />
    </div>
  );
};