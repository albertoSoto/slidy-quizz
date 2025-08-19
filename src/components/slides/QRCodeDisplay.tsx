'use client';

import React from 'react';
import { usePresenterContext } from './PresenterContext';

export const QRCodeDisplay: React.FC = () => {
  const { currentSlide, ngrokStatus } = usePresenterContext();

  if (currentSlide?.type !== 'poll' || !currentSlide.poll || !ngrokStatus.url) {
    return null;
  }

  return (
    <div className="bg-gray-700 rounded-lg p-4 flex-shrink-0">
      <h3 className="text-sm font-medium mb-3">QR Code</h3>
      <div className="text-center">
        <img 
          src={`http://localhost:${process.env.PORT || '3000'}/api/qr/${currentSlide.poll.id}?url=${Buffer.from(ngrokStatus.url).toString('base64')}`}
          alt={`QR Code for ${currentSlide.poll.id}`}
          className="w-48 h-48 mx-auto bg-white rounded-lg shadow-lg"
        />
        <p className="text-sm text-gray-300 mt-2 font-medium">{currentSlide.poll.question}</p>
      </div>
    </div>
  );
};