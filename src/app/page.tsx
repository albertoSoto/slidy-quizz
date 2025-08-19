'use client';

import { useSearchParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import PollInterface from '@/components/PollInterface';
import PollResults from '@/components/PollResults';
import { Poll } from '@/lib/socketio';

export default function Home() {
  const searchParams = useSearchParams();
  const pollId = searchParams?.get('poll');
  const [poll, setPoll] = useState<Poll | null>(null);
  const [showResults, setShowResults] = useState(false);

  const fetchPollData = useCallback(async () => {
    if (!pollId) return;
    
    try {
      const response = await fetch('/api/poll/active');
      if (response.ok) {
        const data = await response.json();
        const foundPoll = data.polls.find((p: Poll) => p.id === pollId);
        setPoll(foundPoll || null);
        
        // If poll exists but is not active, show results
        if (foundPoll && !foundPoll.active) {
          setShowResults(true);
        }
      }
    } catch (error) {
      console.error('Error fetching poll data:', error);
    }
  }, [pollId]);

  useEffect(() => {
    if (pollId) {
      fetchPollData();
    }
  }, [pollId, fetchPollData]);

  // Add ngrok warning bypass header
  useEffect(() => {
    if (window.location.hostname.includes('.ngrok')) {
      // Set the ngrok-skip-browser-warning header for ngrok URLs
      const metaTag = document.createElement('meta');
      metaTag.httpEquiv = 'ngrok-skip-browser-warning';
      metaTag.content = 'true';
      document.head.appendChild(metaTag);
    }
  }, []);

  // Show results view if specifically requested or if poll is inactive
  if (pollId && showResults) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <PollResults pollId={pollId} poll={poll || undefined} />
        <div className="max-w-2xl mx-auto mt-6 text-center">
          <button
            onClick={() => setShowResults(false)}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Back to Voting
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <PollInterface pollId={pollId || undefined} />
      {pollId && poll && !poll.active && (
        <div className="max-w-2xl mx-auto mt-6 text-center">
          <button
            onClick={() => setShowResults(true)}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
          >
            📊 View Results
          </button>
        </div>
      )}
    </div>
  );
}
