import express from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import User from '../models/User';

import dotenv from 'dotenv';
// Load environment variables first
dotenv.config();

const router = express.Router();

// Google OAuth routes
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  (req: any, res: express.Response): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication failed' });
      return;
    }

    // Create JWT token
    const token = jwt.sign(
      { userId: req.user.id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    // Redirect to frontend with token
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}?token=${token}`);
  }
);

// Logout
router.post('/logout', (req, res) => {
  // In a real app, you might want to invalidate the token on the client side
  res.json({ message: 'Logged out successfully' });
});

export default router;