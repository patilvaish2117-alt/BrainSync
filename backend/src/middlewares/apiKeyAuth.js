import crypto from 'crypto';
import { db } from '../config/db.js';

export function requireApiKey(requiredScope = 'read') {
  return async (req, res, next) => {
    try {
      let key = req.headers['x-api-key'];
      const authHeader = req.headers.authorization;
      if (!key && authHeader && authHeader.startsWith('Bearer bs_live_')) {
        key = authHeader.substring(7);
      }

      if (!key) {
        return res.status(401).json({
          success: false,
          error: 'Missing API Key. Provide via X-API-Key header or Authorization: Bearer bs_live_...',
        });
      }

      const keyHash = crypto.createHash('sha256').update(key).digest('hex');
      const apiKeyRecord = await db.collection('api_keys').findOne({ key_hash: keyHash, is_active: true });

      if (!apiKeyRecord) {
        return res.status(401).json({
          success: false,
          error: 'Invalid or revoked API key.',
        });
      }

      const scopes = apiKeyRecord.scopes || [];
      if (requiredScope && !scopes.includes(requiredScope) && !scopes.includes('*')) {
        return res.status(403).json({
          success: false,
          error: `Insufficient API key permissions. Required scope: '${requiredScope}'.`,
        });
      }

      db.collection('api_keys').update(apiKeyRecord.id, { last_used_at: new Date().toISOString() }).catch(() => {});

      req.apiKey = apiKeyRecord;
      next();
    } catch (err) {
      next(err);
    }
  };
}
