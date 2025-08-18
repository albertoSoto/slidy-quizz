import { NextApiRequest, NextApiResponse } from 'next';
import { currentPresentation } from '@/lib/socketio';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  return res.status(200).json({
    hasPresentation: !!currentPresentation,
    currentSlideIndex: currentPresentation?.currentSlideIndex,
    totalSlides: currentPresentation?.slides?.length,
    filename: currentPresentation?.filename,
    slideTitles: currentPresentation?.slides?.map((slide, index) => ({
      index,
      title: slide.title,
      type: slide.type
    }))
  });
}