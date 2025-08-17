import ngrok from '@ngrok/ngrok';

let ngrokUrl: string | null = null;
let ngrokListener: any = null;

export class NgrokService {
  static async start(port: number = 3000): Promise<string> {
    try {
      if (ngrokUrl) {
        console.log('ngrok already running:', ngrokUrl);
        return ngrokUrl;
      }

      const authToken = process.env.NGROK_AUTHTOKEN;
      if (!authToken) {
        console.warn('NGROK_AUTHTOKEN not provided, skipping ngrok setup');
        return `http://localhost:${port}`;
      }

      console.log('Starting ngrok tunnel...');
      
      // Establish the ngrok tunnel
      ngrokListener = await ngrok.forward({
        addr: port,
        authtoken: authToken,
        domain: process.env.NGROK_SUBDOMAIN || undefined,
        region: process.env.NGROK_REGION || 'us',
      });

      ngrokUrl = ngrokListener.url();
      console.log(`ngrok tunnel established: ${ngrokUrl}`);
      
      // Set environment variable for other parts of the app
      process.env.NGROK_URL = ngrokUrl || undefined;
      
      return ngrokUrl || `http://localhost:${port}`;
    } catch (error) {
      console.error('Failed to start ngrok:', error);
      // Fallback to localhost
      const fallbackUrl = `http://localhost:${port}`;
      process.env.NGROK_URL = fallbackUrl;
      return fallbackUrl;
    }
  }

  static async stop(): Promise<void> {
    try {
      if (ngrokListener) {
        console.log('Stopping ngrok tunnel...');
        await ngrokListener.close();
        ngrokListener = null;
        ngrokUrl = null;
        delete process.env.NGROK_URL;
        console.log('ngrok tunnel stopped');
      }
    } catch (error) {
      console.error('Error stopping ngrok:', error);
    }
  }

  static getUrl(): string | null {
    return ngrokUrl || process.env.NGROK_URL || null;
  }

  static isRunning(): boolean {
    return !!ngrokUrl;
  }
}

// Auto-start ngrok when the module is imported (for development)
if (process.env.NODE_ENV === 'development' && process.env.NGROK_AUTHTOKEN) {
  NgrokService.start().catch(console.error);
}

// Cleanup on process exit
process.on('SIGINT', async () => {
  await NgrokService.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await NgrokService.stop();
  process.exit(0);
});