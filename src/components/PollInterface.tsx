'use client';

import { useState, useEffect } from 'react';
import { usePolling } from '@/hooks/useSocket';
import { Poll } from '@/lib/socketio';

interface PollInterfaceProps {
  pollId?: string;
}

export default function PollInterface({ pollId }: PollInterfaceProps) {
  const { activePolls, currentPoll, vote } = usePolling();
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const [hasVoted, setHasVoted] = useState<Record<string, boolean>>({});
  const [votingFor, setVotingFor] = useState<string | null>(null);

  useEffect(() => {
    if (pollId) {
      const poll = activePolls.find(p => p.id === pollId);
      setSelectedPoll(poll || null);
    } else if (currentPoll) {
      setSelectedPoll(currentPoll);
    } else if (activePolls.length > 0) {
      setSelectedPoll(activePolls[0]);
    }
  }, [pollId, activePolls, currentPoll]);

  const handleVote = async (optionId: number) => {
    if (!selectedPoll || hasVoted[selectedPoll.id] || votingFor) return;

    setVotingFor(selectedPoll.id);
    
    try {
      // Vote via Socket.IO for real-time updates
      vote(selectedPoll.id, optionId);
      
      // Also send HTTP request for reliability
      const response = await fetch(`/api/vote/${selectedPoll.id}/${optionId}`, {
        method: 'POST',
      });
      
      if (response.ok) {
        setHasVoted(prev => ({ ...prev, [selectedPoll.id]: true }));
      } else {
        console.error('Vote failed via HTTP');
      }
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setVotingFor(null);
    }
  };

  if (!selectedPoll) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 text-center">
          <div className="text-6xl mb-4">📊</div>
          <h2 className="text-2xl font-bold mb-4">No Active Polls</h2>
          <p className="text-gray-600 dark:text-gray-300">
            Waiting for the presenter to start a poll...
          </p>
          <div className="mt-6">
            <div className="inline-flex items-center gap-2 text-sm text-gray-500">
              <div className="w-2 h-2 bg-yellow-400 rounded-full pulse-indicator"></div>
              Listening for polls
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 fade-in">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 dark:bg-blue-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-white">Live Poll</h1>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${selectedPoll.active ? 'bg-green-400 pulse-indicator' : 'bg-red-400'}`}></div>
              <span className="text-sm text-blue-100">
                {selectedPoll.active ? 'Active' : 'Ended'}
              </span>
            </div>
          </div>
        </div>

        {/* Poll Question */}
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6 text-center">
            {selectedPoll.question}
          </h2>

          {/* Vote Status */}
          {hasVoted[selectedPoll.id] && (
            <div className="mb-6 p-4 bg-green-100 dark:bg-green-900 border border-green-300 dark:border-green-700 rounded-lg text-center">
              <div className="text-green-800 dark:text-green-200 font-medium">
                ✅ Your vote has been recorded!
              </div>
            </div>
          )}

          {/* Poll Options */}
          <div className="space-y-3">
            {selectedPoll.options.map((option) => {
              const percentage = selectedPoll.totalVotes > 0 
                ? (option.votes / selectedPoll.totalVotes) * 100 
                : 0;
              
              return (
                <button
                  key={option.id}
                  onClick={() => handleVote(option.id)}
                  disabled={!selectedPoll.active || hasVoted[selectedPoll.id] || votingFor === selectedPoll.id}
                  className={`w-full p-4 rounded-lg border-2 text-left transition-all duration-200 relative overflow-hidden ${
                    hasVoted[selectedPoll.id]
                      ? 'border-gray-300 dark:border-gray-600 cursor-default'
                      : selectedPoll.active
                      ? 'border-blue-300 hover:border-blue-500 hover:shadow-md poll-option cursor-pointer'
                      : 'border-gray-300 dark:border-gray-600 cursor-not-allowed opacity-75'
                  }`}
                >
                  {/* Results Bar */}
                  {hasVoted[selectedPoll.id] && (
                    <div
                      className="absolute inset-0 bg-blue-100 dark:bg-blue-900 poll-results-bar"
                      style={{ width: `${percentage}%` }}
                    />
                  )}
                  
                  {/* Option Content */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-medium">{option.text}</span>
                    {hasVoted[selectedPoll.id] && (
                      <span className="text-sm font-bold">
                        {option.votes} ({percentage.toFixed(1)}%)
                      </span>
                    )}
                    {votingFor === selectedPoll.id && (
                      <div className="text-sm text-blue-600">
                        <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Total Votes */}
          <div className="mt-6 text-center text-gray-600 dark:text-gray-300">
            <span className="font-medium">{selectedPoll.totalVotes}</span> total votes
          </div>
        </div>
      </div>

      {/* Multiple Polls */}
      {activePolls.length > 1 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-3">Other Active Polls</h3>
          <div className="grid gap-3">
            {activePolls
              .filter(poll => poll.id !== selectedPoll.id)
              .map(poll => (
                <button
                  key={poll.id}
                  onClick={() => setSelectedPoll(poll)}
                  className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 transition-colors text-left"
                >
                  <div className="font-medium">{poll.question}</div>
                  <div className="text-sm text-gray-500 mt-1">{poll.totalVotes} votes</div>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}