import { NextApiRequest, NextApiResponse } from 'next';
import { PresentationService } from '@/lib/presentation';
import { currentPresentation } from '@/lib/socketio';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { slideIndex, slide } = req.body;
    
    let slideToRender = slide;
    
    // If slide is provided directly, use it; otherwise get from current presentation
    if (!slideToRender) {
      if (!currentPresentation || !currentPresentation.slides) {
        return res.status(400).json({ error: 'No presentation loaded and no slide provided' });
      }

      if (slideIndex < 0 || slideIndex >= currentPresentation.slides.length) {
        return res.status(400).json({ error: 'Invalid slide index' });
      }

      slideToRender = currentPresentation.slides[slideIndex];
    }

    const renderedHtml = await PresentationService.renderSlideToHtml(slideToRender);

    return res.status(200).json({
      success: true,
      renderedHtml,
      slide: slideToRender
    });

  } catch (error) {
    console.error('Error rendering slide:', error);
    return res.status(500).json({ 
      error: 'Failed to render slide',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}