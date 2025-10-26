import express from 'express';
import {
  getUserProfile,
  updateUserSettings,
  getUserOrganizations
} from '../controllers/userController';

const router = express.Router();

router.get('/profile', getUserProfile);
router.put('/settings', updateUserSettings);
router.get('/organizations', getUserOrganizations);

export default router;