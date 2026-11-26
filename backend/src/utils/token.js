import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'brainsync-super-secret-jwt-key-2026';
const JWT_EXPIRES_IN = '7d';

export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

export default {
  generateToken,
  verifyToken,
};
