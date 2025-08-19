'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const ActivePolls: React.FC = () => {
  const { activePolls } = usePresenterContext();

  return (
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
            {(activePolls as Array<{id: string; question: string; totalVotes: number; options: Array<{id: string; text: string; votes: number}>}>).map((poll) => (
              <div key={poll.id} className="bg-gray-600 rounded p-2">
                <div className="text-xs font-medium mb-1 truncate">{poll.question}</div>
                <div className="text-xs text-gray-300 mb-2">{poll.totalVotes} votes</div>
                <div className="space-y-1">
                  {poll.options.slice(0, 3).map((option: { id: string; text: string; votes: number }) => {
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
  );
};