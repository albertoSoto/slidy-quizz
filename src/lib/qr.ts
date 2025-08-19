import QRCode from 'qrcode';
import { NgrokService } from './ngrok';

export class QRService {
  static async generateQR(
    pollId: string, 
    format: 'svg' | 'png' | 'dataURL' = 'png', 
    providedBaseUrl?: string
  ): Promise<string | Buffer> {
    try {
      const baseUrl = providedBaseUrl || NgrokService.getUrl() || process.env.NGROK_URL || 'http://localhost:3000';
      
      // Add ngrok-skip-browser-warning header to bypass ngrok browser warning
      let voteUrl = `${baseUrl}?poll=${pollId}`;
      if (baseUrl.includes('.ngrok')) {
        voteUrl = `${baseUrl}?poll=${pollId}&ngrok-skip-browser-warning=true`;
      }
      
      const options = {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M' as const
      };

      switch (format) {
        case 'svg':
          return await QRCode.toString(voteUrl, { 
            ...options, 
            type: 'svg' 
          });
          
        case 'png':
          return await QRCode.toBuffer(voteUrl, { 
            ...options, 
            type: 'png' 
          });
          
        case 'dataURL':
          return await QRCode.toDataURL(voteUrl, options);
          
        default:
          throw new Error('Unsupported QR format');
      }
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  static async generateQRDataURL(pollId: string): Promise<string> {
    return await this.generateQR(pollId, 'dataURL') as string;
  }

  static getVoteUrl(pollId: string): string {
    const baseUrl = NgrokService.getUrl() || process.env.NGROK_URL || 'http://localhost:3000';
    
    // Add ngrok-skip-browser-warning header to bypass ngrok browser warning
    if (baseUrl.includes('.ngrok')) {
      return `${baseUrl}?poll=${pollId}&ngrok-skip-browser-warning=true`;
    }
    
    return `${baseUrl}?poll=${pollId}`;
  }
}