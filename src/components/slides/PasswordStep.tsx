'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const PasswordStep: React.FC = () => {
  const { password, setPassword, handlePasswordSubmit } = usePresenterContext();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-xl w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold mb-2">Presenter Access</h1>
          <p className="text-gray-600 dark:text-gray-300">Enter password to access presentation mode</p>
        </div>
        
        <div className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
            placeholder="Enter password"
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-lg"
            autoFocus
          />
          <button
            onClick={handlePasswordSubmit}
            disabled={!password}
            className="w-full px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg font-medium"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};