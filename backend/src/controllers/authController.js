import bcrypt from 'bcryptjs';
import { db } from '../config/db.js';
import { signToken } from '../utils/token.js';

function safeProfile(profile) {
  if (!profile) return profile;
  const { passwordHash, password_hash, ...safe } = profile;
  return safe;
}

export async function register(req, res, next) {
  try {
    const { email, password, college, branch, semester, bio } = req.body;
    const full_name = req.body.full_name || req.body.fullName;

    if (typeof email !== 'string' || typeof password !== 'string' || typeof full_name !== 'string' || !email.trim() || !password || !full_name.trim()) {
      return res.status(400).json({ success: false, error: 'Email, password, and full name are required for student registration.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }
    const existing = await db.collection('profiles').findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ success: false, error: 'A student account with this email address already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const studentProfile = await db.collection('profiles').create({
      email: cleanEmail,
      passwordHash,
      full_name: full_name.trim(),
      college: typeof college === 'string' && college.trim() ? college.trim() : 'University Student',
      branch: typeof branch === 'string' && branch.trim() ? branch.trim() : 'Engineering',
      semester: Number.parseInt(semester, 10) || 1,
      bio: typeof bio === 'string' && bio.trim() ? bio.trim() : 'BrainSync Student Member',
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(full_name.trim())}`,
      role: 'student',
      is_banned: false,
    });

    const token = signToken({ id: studentProfile.id, email: studentProfile.email, role: 'student' });
    res.status(201).json({
      success: true,
      message: 'Student account registered successfully! Welcome to BrainSync.',
      token,
      user: safeProfile(studentProfile),
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ success: false, error: 'A student account with this email address already exists. Please log in.' });
    }
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ success: false, error: 'Please enter your registered email and password.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const student = await db.collection('profiles').findOne({ email: cleanEmail });
    if (!student || student.is_banned) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const storedHash = student.passwordHash || student.password_hash;
    if (!storedHash) {
      return res.status(401).json({ success: false, error: 'This account needs a password reset before it can be used.' });
    }

    const passwordMatches = await bcrypt.compare(password, storedHash);
    if (!passwordMatches) {
      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    const token = signToken({ id: student.id, email: student.email, role: 'student' });
    res.json({ success: true, message: 'Student authentication successful.', token, user: safeProfile(student) });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    res.json({ success: true, user: safeProfile(req.user) });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { full_name, college, branch, semester, bio, avatar_url } = req.body;
    const updates = {};
    if (typeof full_name === 'string' && full_name.trim()) updates.full_name = full_name.trim();
    if (typeof college === 'string') updates.college = college.trim();
    if (typeof branch === 'string') updates.branch = branch.trim();
    if (semester !== undefined) updates.semester = Number.parseInt(semester, 10);
    if (typeof bio === 'string') updates.bio = bio.trim();
    if (typeof avatar_url === 'string' && avatar_url.trim()) updates.avatar_url = avatar_url.trim();

    const updated = await db.collection('profiles').update(req.user.id, updates);
    if (!updated) return res.status(404).json({ success: false, error: 'Student profile not found.' });
    res.json({ success: true, message: 'Academic profile updated successfully.', user: safeProfile(updated) });
  } catch (err) {
    next(err);
  }
}
