import { Request, Response } from 'express';
import User from '../models/User';

// Get user profile
export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const user = await User.findById(userId);
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    // Return user data with apiKey masked for security
    const userData = {
      _id: user._id,
      googleId: user.googleId,
      email: user.email,
      name: user.name,
      picture: user.picture,
      apiModel: user.apiModel || 'gemini-pro-latest',
      hasApiKey: !!user.apiKey, // Boolean flag to indicate if API key is set
      organizations: user.organizations,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
    
    res.status(200).json(userData);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user profile', error });
  }
};

// Update user settings (API key and model)
export const updateUserSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { apiKey, apiModel } = req.body;
    
    const user = await User.findByIdAndUpdate(
      userId,
      { apiKey, apiModel },
      { new: true }
    ).select('-apiKey');
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'Error updating user settings', error });
  }
};

// Get user's organizations
export const getUserOrganizations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const user = await User.findById(userId).populate('organizations');
    
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    res.status(200).json(user.organizations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching user organizations', error });
  }
};