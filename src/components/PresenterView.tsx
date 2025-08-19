'use client';

import React from 'react';
import { PresenterProvider, usePresenterContext } from './slides/PresenterContext';
import { PasswordStep } from './slides/PasswordStep';
import { FileSelectionStep } from './slides/FileSelectionStep';
import { MainPresentationView } from './slides/MainPresentationView';

const PresenterViewContent: React.FC = () => {
  const { currentStep } = usePresenterContext();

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