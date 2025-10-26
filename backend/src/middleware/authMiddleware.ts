import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', async (err, decoded: any) => {
    if (err) {
      res.status(403).json({ message: 'Invalid or expired token' });
      return;
    }
    
    try {
      // Check if user exists
      const user = await User.findById(decoded.userId);
      if (!user) {
        res.status(401).json({ message: 'Invalid token' });
        return;
      }

      // Add userId to request object
      (req as any).user = { userId: decoded.userId };
      next();
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
  });
};