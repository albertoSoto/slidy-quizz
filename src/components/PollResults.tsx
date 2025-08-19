'use client';

import { useEffect, useState, useCallback } from 'react';
import { Poll } from '@/lib/socketio';

interface PollResultsProps {
  pollId: string;
  poll?: Poll;
}

export default function PollResults({ pollId, poll: initialPoll }: PollResultsProps) {
  const [poll, setPoll] = useState<Poll | null>(initialPoll || null);
  const [loading, setLoading] = useState(!initialPoll);

  const fetchPollResults = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/poll/active');
      if (response.ok) {
        const data = await response.json();
        const foundPoll = data.polls.find((p: Poll) => p.id === pollId);
        setPoll(foundPoll || null);
      }
    } catch (error) {
      console.error('Error fetching poll results:', error);
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  useEffect(() => {
    if (!initialPoll) {
      fetchPollResults();
    }
  }, [pollId, initialPoll, fetchPollResults]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 text-center">
          <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>Loading results...</p>
        </div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 text-center">
          <div className="text-4xl mb-4">❓</div>
          <h2 className="text-xl font-bold mb-2">Poll Not Found</h2>
          <p className="text-gray-600 dark:text-gray-300">
            The poll &quot;{pollId}&quot; could not be found or may have been removed.
          </p>
        </div>
      </div>
    );
  }

  const maxVotes = Math.max(...poll.options.map(option => option.votes));

  return (
    <div className="max-w-4xl mx-auto p-6 fade-in">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 text-white">
          <h1 className="text-3xl font-bold mb-2">{poll.question}</h1>
          <div className="flex items-center gap-4">
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
              📊 Poll Results
            </span>
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
              {poll.totalVotes} votes
            </span>
            <span className={`px-3 py-1 rounded-full text-sm ${
              poll.active ? 'bg-green-500/20' : 'bg-red-500/20'
            }`}>
              {poll.active ? '🟢 Active' : '🔴 Ended'}
            </span>
          </div>
        </div>

        {/* Results */}
        <div className="p-8">
          {poll.totalVotes === 0 ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-4">🗳️</div>
              <h3 className="text-xl font-semibold mb-2">No votes yet</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Waiting for participants to vote...
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {poll.options
                .sort((a, b) => b.votes - a.votes) // Sort by votes descending
                .map((option, index) => {
                  const percentage = (option.votes / poll.totalVotes) * 100;
                  const isWinner = option.votes === maxVotes && option.votes > 0;
                  
                  return (
                    <div
                      key={option.id}
                      className={`relative p-6 rounded-xl border-2 transition-all duration-500 ${
                        isWinner
                          ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-900/20'
                          : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {/* Winner badge */}
                      {isWinner && (
                        <div className="absolute -top-3 left-6">
                          <span className="bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-bold">
                            🏆 Winner
                          </span>
                        </div>
                      )}
                      
                      {/* Rank */}
                      <div className="absolute top-4 right-4">
                        <span className="text-2xl font-bold text-gray-400">
                          #{index + 1}
                        </span>
                      </div>

                      {/* Option content */}
                      <div className="mb-4">
                        <h3 className="text-xl font-semibold mb-2">{option.text}</h3>
                        <div className="flex items-center gap-4">
                          <span className="text-3xl font-bold text-blue-600">
                            {option.votes}
                          </span>
                          <span className="text-lg text-gray-600 dark:text-gray-300">
                            votes ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ease-out ${
                            isWinner 
                              ? 'bg-gradient-to-r from-yellow-400 to-yellow-500'
                              : 'bg-gradient-to-r from-blue-500 to-blue-600'
                          }`}
                          style={{ 
                            width: `${percentage}%`,
                            animationDelay: `${index * 0.1}s`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Summary */}
          <div className="mt-8 p-6 bg-gray-50 dark:bg-gray-900 rounded-xl">
            <h3 className="text-lg font-semibold mb-4">Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">{poll.totalVotes}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Total Votes</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{poll.options.length}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Options</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {maxVotes > 0 ? Math.round((maxVotes / poll.totalVotes) * 100) : 0}%
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">Top Choice</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {poll.options.filter(opt => opt.votes === maxVotes).length}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {poll.options.filter(opt => opt.votes === maxVotes).length === 1 ? 'Clear Winner' : 'Tied'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}