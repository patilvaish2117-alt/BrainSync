import bcrypt from 'bcryptjs';
import { db } from '../config/db.js';
import { generateToken } from '../utils/token.js';

export const register = (req, res) => {
  const { email, password, full_name, college, branch, semester, bio } = req.body;

  if (!email || !password || !full_name) {
    return res.status(400).json({
      success: false,
      error: 'Email, password, and full name are required.',
    });
  }

  const existing = db.table('users').findOne((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({
      success: false,
      error: 'An account with this email address already exists.',
    });
  }

  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  const newUser = db.table('users').insert({
    email: email.toLowerCase(),
    passwordHash,
    full_name,
    avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(full_name)}`,
    college: college || 'University Student',
    branch: branch || 'General Engineering',
    semester: Number(semester) || 1,
    bio: bio || 'BrainSync Student Member',
    role: 'student',
    is_banned: false,
  });

  const token = generateToken(newUser);

  res.status(201).json({
    success: true,
    message: 'Registration successful! Welcome to BrainSync.',
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      full_name: newUser.full_name,
      avatar_url: newUser.avatar_url,
      college: newUser.college,
      branch: newUser.branch,
      semester: newUser.semester,
      bio: newUser.bio,
      role: newUser.role,
    },
  });
};

export const login = (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Email and password are required.',
    });
  }

  const user = db.table('users').findOne((u) => u.email.toLowerCase() === email.toLowerCase());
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

  const isMatch = bcrypt.compareSync(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid email or password.',
    });
  }

  const token = generateToken(user);

  res.status(200).json({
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
};

export const getMe = (req, res) => {
  const user = db.table('users').findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  // Get user's statistics
  const joinedGroupsCount = db.table('group_members').count((m) => m.user_id === user.id);
  const uploadedResourcesCount = db.table('resources').count((r) => r.uploader_id === user.id);
  const unreadNotifications = db.table('notifications').count((n) => n.user_id === user.id && !n.is_read);

  res.status(200).json({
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
};

export const updateProfile = (req, res) => {
  const { full_name, college, branch, semester, bio, avatar_url } = req.body;

  const updated = db.table('users').update(req.user.id, {
    ...(full_name && { full_name }),
    ...(college && { college }),
    ...(branch && { branch }),
    ...(semester && { semester: Number(semester) }),
    ...(bio !== undefined && { bio }),
    ...(avatar_url && { avatar_url }),
  });

  res.status(200).json({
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
};

export const getUserById = (req, res) => {
  const user = db.table('users').findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const joinedGroups = db.table('group_members').find((m) => m.user_id === user.id);
  const uploadedResources = db.table('resources').find((r) => r.uploader_id === user.id);

  res.status(200).json({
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
};

export default {
  register,
  login,
  getMe,
  updateProfile,
  getUserById,
};
