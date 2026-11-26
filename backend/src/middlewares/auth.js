import { verifyToken } from '../utils/token.js';
import { db } from '../config/db.js';

export const authenticateUser = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. No token provided.',
    });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired session token. Please log in again.',
    });
  }

  const user = db.table('users').findById(decoded.id);

  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'User account not found.',
    });
  }

  if (user.is_banned) {
    return res.status(403).json({
      success: false,
      error: 'Account suspended. Please contact platform administration.',
    });
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    full_name: user.full_name,
    avatar_url: user.avatar_url,
    college: user.college,
    branch: user.branch,
    semester: user.semester,
  };

  next();
};

export default authenticateUser;
