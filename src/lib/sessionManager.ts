// Session management for presenter authentication
export interface PresenterSession {
  token: string;
  password: string;
  timestamp: number;
  expires: number;
}

const SESSION_KEY = 'presenter_session';
const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours in milliseconds

export class SessionManager {
  static generateToken(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15) + 
           Date.now().toString(36);
  }

  static createSession(password: string): PresenterSession {
    const now = Date.now();
    const session: PresenterSession = {
      token: this.generateToken(),
      password,
      timestamp: now,
      expires: now + SESSION_DURATION
    };
    
    if (typeof window !== 'undefined') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    
    return session;
  }

  static getSession(): PresenterSession | null {
    if (typeof window === 'undefined') return null;
    
    try {
      const sessionData = localStorage.getItem(SESSION_KEY);
      if (!sessionData) return null;
      
      const session: PresenterSession = JSON.parse(sessionData);
      
      // Check if session has expired
      if (Date.now() > session.expires) {
        this.clearSession();
        return null;
      }
      
      return session;
    } catch (error) {
      console.error('Error retrieving session:', error);
      this.clearSession();
      return null;
    }
  }

  static updateSession(session: PresenterSession): void {
    if (typeof window !== 'undefined') {
      // Extend expiration
      session.expires = Date.now() + SESSION_DURATION;
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  }

  static isValidSession(): boolean {
    const session = this.getSession();
    return session !== null && Date.now() < session.expires;
  }

  static clearSession(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  static getSessionPassword(): string | null {
    const session = this.getSession();
    return session?.password || null;
  }

  static refreshSession(): void {
    const session = this.getSession();
    if (session) {
      this.updateSession(session);
    }
  }
}