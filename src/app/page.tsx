'use client';

import { useSearchParams } from 'next/navigation';
import PollInterface from '@/components/PollInterface';

export default function Home() {
  const searchParams = useSearchParams();
  const pollId = searchParams.get('poll');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <PollInterface pollId={pollId || undefined} />
    </div>
  );
}
