'use client';

import React from 'react';
import { ConnectionStatus } from './ConnectionStatus';
import { QRCodeDisplay } from './QRCodeDisplay';
import { ActivePolls } from './ActivePolls';
import { SlidesOverview } from './SlidesOverview';

export const PresenterSidebar: React.FC = () => {
  return (
    <div className="w-80 bg-gray-800 p-2 flex flex-col gap-2 min-h-0">
      <ConnectionStatus />
      <QRCodeDisplay />
      <ActivePolls />
      <SlidesOverview />
    </div>
  );
};