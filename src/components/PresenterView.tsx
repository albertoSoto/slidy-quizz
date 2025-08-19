'use client';

import React from 'react';
import { PresenterProvider, usePresenterContext } from './slides/PresenterContext';
import { PasswordStep } from './slides/PasswordStep';
import { FileSelectionStep } from './slides/FileSelectionStep';
import { MainPresentationView } from './slides/MainPresentationView';

const PresenterViewContent: React.FC = () => {
  const { currentStep, sessionLoading } = usePresenterContext();

  if (sessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Checking authentication...</p>
        </div>
      </div>
    );
  }

  switch (currentStep) {
    case 'password':
      return <PasswordStep />;
    case 'fileSelect':
      return <FileSelectionStep />;
    case 'presenting':
      return <MainPresentationView />;
    default:
      return <PasswordStep />;
  }
};

export default function PresenterView() {
  return (
    <PresenterProvider>
      <PresenterViewContent />
    </PresenterProvider>
  );
}