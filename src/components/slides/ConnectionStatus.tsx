'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const ConnectionStatus: React.FC = () => {
  const { ngrokStatus, ngrokStarting, startNgrok } = usePresenterContext();

  return (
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
  );
};