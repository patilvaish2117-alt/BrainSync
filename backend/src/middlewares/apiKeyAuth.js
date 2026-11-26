import crypto from 'crypto';
import { db } from '../config/db.js';
import { verifyToken } from '../utils/token.js';

/**
 * Universal Authentication Middleware for /api/v1 endpoints
 * Supports both X-API-Key header (external programmatic access) and Bearer JWT (frontend access)
 */
export const authenticateApiKeyOrJwt = (req, res, next) => {
  // 1. Check for X-API-Key header or Authorization: Bearer bs_live_...
  let rawKey = req.headers['x-api-key'];
  const authHeader = req.headers.authorization;

  if (!rawKey && authHeader && authHeader.startsWith('Bearer bs_live_')) {
    rawKey = authHeader.split(' ')[1];
  }

  if (rawKey) {
    if (!rawKey.startsWith('bs_live_')) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API key format. BrainSync API keys must begin with "bs_live_".',
      });
    }

    const keyHash = crypto.createHash('sha256').update(rawKey.trim()).digest('hex');
    const apiKey = db.table('api_keys').findOne((k) => k.key_hash === keyHash && k.is_active);

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        error: 'Invalid, deactivated, or revoked API key.',
      });
    }

    // Check expiration if set
    if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
      return res.status(401).json({
        success: false,
        error: 'This API key has expired. Please generate a new key.',
      });
    }

    // Update last_used_at asynchronously
    db.table('api_keys').update(apiKey.id, { last_used_at: new Date().toISOString() });

    // Attach user profile associated with key
    const user = db.table('users').findById(apiKey.user_id);
    if (!user || user.is_banned) {
      return res.status(403).json({
        success: false,
        error: 'The account owning this API key is suspended or no longer exists.',
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      college: user.college,
      branch: user.branch,
      semester: user.semester,
    };
    req.apiKey = apiKey;
    req.authType = 'api_key';
    return next();
  }

  // 2. Fallback to JWT Bearer authentication
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session token.',
      });
    }

    const user = db.table('users').findById(decoded.id);
    if (!user || user.is_banned) {
      return res.status(403).json({
        success: false,
        error: 'User account suspended or not found.',
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      college: user.college,
      branch: user.branch,
      semester: user.semester,
    };
    req.authType = 'jwt';
    return next();
  }

  // 3. No valid authentication credentials provided
  return res.status(401).json({
    success: false,
    error: 'Authentication required. Provide an API key via "X-API-Key: bs_live_..." header or Bearer JWT token.',
  });
};

/**
 * Scope enforcement middleware for API keys
 */
export const requireScope = (scope) => {
  return (req, res, next) => {
    if (req.authType === 'api_key' && req.apiKey) {
      const scopes = req.apiKey.scopes || ['read'];
      if (!scopes.includes(scope) && !scopes.includes('*')) {
        return res.status(403).json({
          success: false,
          error: `Forbidden: API key does not have the required "${scope}" permission scope.`,
        });
      }
    }
    next();
  };
};

export default {
  authenticateApiKeyOrJwt,
  requireScope,
};
