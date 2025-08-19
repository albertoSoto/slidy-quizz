import ngrok from '@ngrok/ngrok';

let ngrokUrl: string | null = null;
let ngrokListener: { url(): string | null; close(): Promise<void> } | null = null;
let isStarting: boolean = false;

export class NgrokService {
  static async start(port: number = 3000): Promise<string> {
    try {
      // If already running, return existing URL
      if (ngrokUrl && ngrokListener) {
        console.log('ngrok already running:', ngrokUrl);
        return ngrokUrl;
      }

      // If already starting, wait for it to complete
      if (isStarting) {
        console.log('ngrok is already starting, waiting...');
        // Wait for the current start process to complete
        let attempts = 0;
        while (isStarting && attempts < 30) { // Wait max 30 seconds
          await new Promise(resolve => setTimeout(resolve, 1000));
          attempts++;
          if (ngrokUrl) {
            console.log('ngrok started by another process:', ngrokUrl);
            return ngrokUrl;
          }
        }
        if (isStarting) {
          throw new Error('Timeout waiting for ngrok to start');
        }
      }

      const authToken = process.env.NGROK_AUTHTOKEN;
      if (!authToken) {
        console.warn('NGROK_AUTHTOKEN not provided, skipping ngrok setup');
        return `http://localhost:${port}`;
      }

      isStarting = true;
      console.log('Attempting to start ngrok...');
      
      try {
        // First close any existing tunnel
        if (ngrokListener) {
          console.log('Closing existing ngrok tunnel...');
          await ngrokListener.close();
          ngrokListener = null;
          ngrokUrl = null;
        }

        console.log('Starting ngrok tunnel...');
        
        // Establish the ngrok tunnel
        ngrokListener = await ngrok.forward({
          addr: port,
          authtoken: authToken,
          domain: process.env.NGROK_SUBDOMAIN || undefined,
          region: process.env.NGROK_REGION || 'us',
        });

        ngrokUrl = ngrokListener.url() || null;
        console.log(`ngrok tunnel established: ${ngrokUrl}`);
        
        // Set environment variable for other parts of the app
        process.env.NGROK_URL = ngrokUrl || undefined;
        
        return ngrokUrl || `http://localhost:${port}`;
      } finally {
        isStarting = false;
      }
    } catch (error) {
      isStarting = false;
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
        isStarting = false;
        delete process.env.NGROK_URL;
        console.log('ngrok tunnel stopped');
      }
    } catch (error) {
      console.error('Error stopping ngrok:', error);
      isStarting = false;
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
// Protected against multiple instances by the start() method logic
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