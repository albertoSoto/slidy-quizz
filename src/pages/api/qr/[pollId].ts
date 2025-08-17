import { NextApiRequest, NextApiResponse } from 'next';
import { QRService } from '@/lib/qr';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { pollId } = req.query;
    
    if (!pollId || typeof pollId !== 'string') {
      return res.status(400).json({ error: 'Invalid poll ID' });
    }

    // Get format from query parameter (default to png)
    const format = (req.query.format as string) || 'png';
    
    if (!['png', 'svg', 'dataURL'].includes(format)) {
      return res.status(400).json({ error: 'Invalid format. Supported: png, svg, dataURL' });
    }

    const qrResult = await QRService.generateQR(pollId, format as 'png' | 'svg' | 'dataURL');

    switch (format) {
      case 'png':
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
        return res.send(qrResult);
        
      case 'svg':
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.send(qrResult);
        
      case 'dataURL':
        return res.status(200).json({ 
          success: true, 
          dataURL: qrResult,
          pollId,
          voteUrl: QRService.getVoteUrl(pollId)
        });
        
      default:
        return res.status(400).json({ error: 'Unsupported format' });
    }

  } catch (error) {
    console.error('Error generating QR code:', error);
    return res.status(500).json({ 
      error: 'Failed to generate QR code',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}