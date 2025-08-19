import { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { token, password } = req.body;
    
    if (!token || !password) {
      return res.status(400).json({ 
        success: false, 
        error: 'Token and password are required' 
      });
    }

    // Validate password against environment variable
    const PRESENTER_PASSWORD = process.env.PRESENTER_PASSWORD || 'presenter123';
    
    if (password !== PRESENTER_PASSWORD) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    // Token is valid if password matches (simple validation)
    // In a production environment, you might want to store sessions server-side
    return res.status(200).json({ 
      success: true, 
      valid: true,
      message: 'Session is valid'
    });

  } catch (error) {
    console.error('Error validating session:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
}