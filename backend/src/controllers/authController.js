import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../config/db.js';
import { generateToken } from '../utils/token.js';
import { profileService, isSupabaseConfigured } from '../services/supabaseService.js';

export const register = async (req, res) => {
  try {
    const { email, password, full_name, college, branch, semester, bio } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, and full name are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check existing in active database
    let existing = db.table('profiles').findOne((u) => u.email.toLowerCase() === normalizedEmail);
    if (!existing && isSupabaseConfigured()) {
      try {
        existing = await profileService.getByEmail(normalizedEmail);
      } catch (e) {
        console.warn('[Supabase Check Warning]:', e.message);
      }
    }

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email address already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = crypto.randomUUID();

    const newProfile = {
      id: userId,
      email: normalizedEmail,
      passwordHash,
      full_name: full_name.trim(),
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(full_name)}`,
      college: college?.trim() || 'University Student',
      branch: branch?.trim() || 'General Engineering',
      semester: Number(semester) || 1,
      bio: bio?.trim() || 'BrainSync Student Member',
      role: 'student',
      is_banned: false,
    };

    // Save to local active store
    const createdUser = db.table('profiles').insert(newProfile);

    // If Supabase is connected, sync to profiles table
    if (isSupabaseConfigured()) {
      try {
        await profileService.create(newProfile);
      } catch (err) {
        console.warn('[Supabase Sync Warning on Register]:', err.message);
      }
    }

    const token = generateToken(createdUser);

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to BrainSync.',
      token,
      user: {
        id: createdUser.id,
        email: createdUser.email,
        full_name: createdUser.full_name,
        avatar_url: createdUser.avatar_url,
        college: createdUser.college,
        branch: createdUser.branch,
        semester: createdUser.semester,
        bio: createdUser.bio,
        role: createdUser.role,
      },
    });
  } catch (err) {
    console.error('[Register Error]:', err);
    return res.status(500).json({
      success: false,
      error: 'An unexpected error occurred during registration. Please try again.',
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    let user = db.table('profiles').findOne((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user && isSupabaseConfigured()) {
      try {
        user = await profileService.getByEmail(normalizedEmail);
      } catch (e) {
        console.warn('[Supabase Login Query Warning]:', e.message);
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    if (user.is_banned) {
      return res.status(403).json({
        success: false,
        error: 'Your account has been suspended by an administrator.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.',
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Welcome back!',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        college: user.college,
        branch: user.branch,
        semester: user.semester,
        bio: user.bio,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('[Login Error]:', err);
    return res.status(500).json({
      success: false,
      error: 'An unexpected error occurred during login. Please try again.',
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = db.table('profiles').findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const joinedGroupsCount = db.table('group_members').count((m) => m.user_id === user.id);
    const uploadedResourcesCount = db.table('resources').count((r) => r.uploader_id === user.id);
    const unreadNotifications = db.table('notifications').count((n) => n.user_id === user.id && !n.is_read);

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        college: user.college,
        branch: user.branch,
        semester: user.semester,
        bio: user.bio,
        role: user.role,
        joinedGroupsCount,
        uploadedResourcesCount,
        unreadNotifications,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error('[GetMe Error]:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve profile.' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { full_name, college, branch, semester, bio, avatar_url } = req.body;

    const updates = {
      ...(full_name && { full_name: full_name.trim() }),
      ...(college && { college: college.trim() }),
      ...(branch && { branch: branch.trim() }),
      ...(semester && { semester: Number(semester) }),
      ...(bio !== undefined && { bio: bio.trim() }),
      ...(avatar_url && { avatar_url }),
    };

    const updated = db.table('profiles').update(req.user.id, updates);

    if (isSupabaseConfigured()) {
      try {
        await profileService.update(req.user.id, updates);
      } catch (err) {
        console.warn('[Supabase Sync Warning on Profile Update]:', err.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        id: updated.id,
        email: updated.email,
        full_name: updated.full_name,
        avatar_url: updated.avatar_url,
        college: updated.college,
        branch: updated.branch,
        semester: updated.semester,
        bio: updated.bio,
        role: updated.role,
      },
    });
  } catch (err) {
    console.error('[UpdateProfile Error]:', err);
    return res.status(500).json({ success: false, error: 'Failed to update profile.' });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = db.table('profiles').findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const joinedGroups = db.table('group_members').find((m) => m.user_id === user.id);
    const uploadedResources = db.table('resources').find((r) => r.uploader_id === user.id);

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        college: user.college,
        branch: user.branch,
        semester: user.semester,
        bio: user.bio,
        joinedGroupsCount: joinedGroups.length,
        uploadedResourcesCount: uploadedResources.length,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error('[GetUserById Error]:', err);
    return res.status(500).json({ success: false, error: 'Failed to retrieve user.' });
  }
};

export default {
  register,
  login,
  getMe,
  updateProfile,
  getUserById,
};
