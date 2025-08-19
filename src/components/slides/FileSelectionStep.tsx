'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const FileSelectionStep: React.FC = () => {
  const { 
    availablePresentations, 
    selectedFile, 
    setSelectedFile, 
    loading, 
    loadPresentation, 
    setCurrentStep 
  } = usePresenterContext();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-xl w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold mb-2">Select Presentation</h1>
          <p className="text-gray-600 dark:text-gray-300">Choose a presentation file to load</p>
        </div>
        
        <div className="space-y-4">
          <select
            value={selectedFile}
            onChange={(e) => setSelectedFile(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-lg"
            autoFocus
          >
            <option value="">Choose a presentation...</option>
            {availablePresentations.map((file) => (
              <option key={file} value={file}>
                {file}
              </option>
            ))}
          </select>
          
          <div className="flex gap-3">
            <button
              onClick={() => setCurrentStep('password')}
              className="px-4 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Back
            </button>
            <button
              onClick={loadPresentation}
              disabled={!selectedFile || loading}
              className="flex-1 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {loading ? 'Loading...' : 'Start Presentation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};