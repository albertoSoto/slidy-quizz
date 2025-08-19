'use client';

import { useParams } from 'next/navigation';
import PollResults from '@/components/PollResults';

export default function ResultsPage() {
  const params = useParams();
  const pollId = params?.pollId as string;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <PollResults pollId={pollId} />
    </div>
  );
}