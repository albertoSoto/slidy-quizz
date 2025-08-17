'use client';

import { useState, useEffect } from 'react';
import { usePolling, useSocket } from '@/hooks/useSocket';
import { Poll } from '@/lib/socketio';

export default function AdminPage() {
  const { activePolls } = usePolling();
  const { isConnected, connectedClients } = useSocket();
  const [allPolls, setAllPolls] = useState<Poll[]>([]);
  const [newPoll, setNewPoll] = useState({
    id: '',
    question: '',
    options: ['', '']
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAllPolls();
  }, []);

  const fetchAllPolls = async () => {
    try {
      const response = await fetch('/api/poll');
      const data = await response.json();
      if (response.ok) {
        setAllPolls(data.polls || []);
      }
    } catch (error) {
      console.error('Error fetching polls:', error);
    }
  };

  const createPoll = async () => {
    if (!newPoll.id || !newPoll.question || newPoll.options.some(opt => !opt.trim())) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/poll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: newPoll.id,
          question: newPoll.question,
          options: newPoll.options.filter(opt => opt.trim())
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setNewPoll({ id: '', question: '', options: ['', ''] });
        fetchAllPolls();
        alert('Poll created successfully!');
      } else {
        alert(data.error || 'Failed to create poll');
      }
    } catch (error) {
      console.error('Error creating poll:', error);
      alert('Failed to create poll');
    } finally {
      setLoading(false);
    }
  };

  const addOption = () => {
    setNewPoll(prev => ({
      ...prev,
      options: [...prev.options, '']
    }));
  };

  const removeOption = (index: number) => {
    if (newPoll.options.length > 2) {
      setNewPoll(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }));
    }
  };

  const updateOption = (index: number, value: string) => {
    setNewPoll(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => i === index ? value : opt)
    }));
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl">
          {/* Header */}
          <div className="bg-blue-600 dark:bg-blue-700 px-6 py-4 rounded-t-xl">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold text-white">Poll Administration</h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  <span className="text-sm text-blue-100">
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <span className="text-xs text-blue-200">
                  {connectedClients} online
                </span>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Create New Poll */}
              <div>
                <h2 className="text-lg font-bold mb-4">Create New Poll</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Poll ID</label>
                    <input
                      type="text"
                      value={newPoll.id}
                      onChange={(e) => setNewPoll(prev => ({ ...prev, id: e.target.value }))}
                      placeholder="e.g., user-satisfaction"
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Question</label>
                    <input
                      type="text"
                      value={newPoll.question}
                      onChange={(e) => setNewPoll(prev => ({ ...prev, question: e.target.value }))}
                      placeholder="What's your question?"
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Options</label>
                    <div className="space-y-2">
                      {newPoll.options.map((option, index) => (
                        <div key={index} className="flex gap-2">
                          <input
                            type="text"
                            value={option}
                            onChange={(e) => updateOption(index, e.target.value)}
                            placeholder={`Option ${index + 1}`}
                            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                          />
                          {newPoll.options.length > 2 && (
                            <button
                              onClick={() => removeOption(index)}
                              className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    
                    <button
                      onClick={addOption}
                      className="mt-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm"
                    >
                      + Add Option
                    </button>
                  </div>

                  <button
                    onClick={createPoll}
                    disabled={loading}
                    className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {loading ? 'Creating...' : 'Create Poll'}
                  </button>
                </div>
              </div>

              {/* Active Polls */}
              <div>
                <h2 className="text-lg font-bold mb-4">Active Polls</h2>
                
                {activePolls.length > 0 ? (
                  <div className="space-y-4">
                    {activePolls.map((poll) => (
                      <div key={poll.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-medium">{poll.question}</h3>
                          <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded text-xs">
                            Active
                          </span>
                        </div>
                        
                        <div className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                          ID: {poll.id} • {poll.totalVotes} total votes
                        </div>
                        
                        <div className="space-y-2">
                          {poll.options.map((option) => {
                            const percentage = poll.totalVotes > 0 
                              ? (option.votes / poll.totalVotes) * 100 
                              : 0;
                            
                            return (
                              <div key={option.id} className="flex items-center justify-between text-sm">
                                <span className="truncate mr-2">{option.text}</span>
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                    <div
                                      className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                  <span className="font-medium">{option.votes}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-2xl mb-2">📊</div>
                    <p className="text-sm">No active polls</p>
                  </div>
                )}
              </div>
            </div>

            {/* All Polls History */}
            <div className="mt-8">
              <h2 className="text-lg font-bold mb-4">All Polls</h2>
              
              {allPolls.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-200 dark:border-gray-700 rounded-lg">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-4 py-2 text-left text-sm font-medium">ID</th>
                        <th className="px-4 py-2 text-left text-sm font-medium">Question</th>
                        <th className="px-4 py-2 text-left text-sm font-medium">Status</th>
                        <th className="px-4 py-2 text-left text-sm font-medium">Total Votes</th>
                        <th className="px-4 py-2 text-left text-sm font-medium">Options</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allPolls.map((poll) => (
                        <tr key={poll.id} className="border-t border-gray-200 dark:border-gray-700">
                          <td className="px-4 py-2 text-sm font-mono">{poll.id}</td>
                          <td className="px-4 py-2 text-sm">{poll.question}</td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`px-2 py-1 rounded text-xs ${
                              poll.active 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            }`}>
                              {poll.active ? 'Active' : 'Ended'}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-sm">{poll.totalVotes}</td>
                          <td className="px-4 py-2 text-sm">{poll.options.length} options</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p className="text-sm">No polls created yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}