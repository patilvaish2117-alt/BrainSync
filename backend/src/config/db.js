import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { supabaseAdmin } from './supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'brainsync_db.json');
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

// Ensure data and uploads directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const isSupabaseConfigured = () => {
  return (
    Boolean(process.env.SUPABASE_URL) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) &&
    !process.env.SUPABASE_URL.includes('placeholder') &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('placeholder')
  );
};

// Initial data without pre-seeded mock personas; preserves genuine registered users
const generateInitialData = () => {
  // Genuine user account: Vaishnavi Patil (SVYASA, Semester 3)
  const genuineUser = {
    id: 'e0e479c4-7df3-4c90-9993-9c8efcfb9a01',
    email: 'patilvaish2117@gmail.com',
    passwordHash: '$2b$10$KLgB9ylea3U5waGxomgTzu7JkdxKy8gnIvpsve8pqk5SA9LxYkrdW',
    full_name: 'Vaishnavi Patil',
    avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Vaishnavi%20Patil',
    college: 'SVYASA',
    branch: 'Computer Science & Engineering',
    semester: 3,
    bio: 'BrainSync Student Member',
    role: 'student',
    is_banned: false,
    created_at: '2026-11-26T09:39:43.983Z',
  };

  return {
    users: [genuineUser],
    profiles: [genuineUser],
    groups: [],
    group_members: [],
    group_invitations: [],
    group_join_requests: [],
    resources: [],
    resource_votes: [],
    chat_messages: [],
    discussions: [],
    discussion_replies: [],
    group_pomodoro_state: [],
    study_sessions: [],
    session_rsvps: [],
    notifications: [],
    reports: [],
    audit_logs: [],
    api_keys: [],
    webhooks: [],
    webhook_deliveries: [],
  };
};

class DatabaseManager {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);

        // Alias profiles and users
        if (!this.data.profiles && this.data.users) {
          this.data.profiles = this.data.users;
        } else if (!this.data.users && this.data.profiles) {
          this.data.users = this.data.profiles;
        }

        // Filter out any obsolete demo personas (aarav, admin@brainsync.edu, etc.)
        if (Array.isArray(this.data.users)) {
          this.data.users = this.data.users.filter(
            (u) => !u.email.endsWith('@brainsync.edu') && !u.id.startsWith('u-')
          );
          // Ensure genuine user is preserved
          const hasGenuine = this.data.users.some(
            (u) => u.email.toLowerCase() === 'patilvaish2117@gmail.com'
          );
          if (!hasGenuine) {
            this.data.users.push({
              id: 'e0e479c4-7df3-4c90-9993-9c8efcfb9a01',
              email: 'patilvaish2117@gmail.com',
              passwordHash: '$2b$10$KLgB9ylea3U5waGxomgTzu7JkdxKy8gnIvpsve8pqk5SA9LxYkrdW',
              full_name: 'Vaishnavi Patil',
              avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Vaishnavi%20Patil',
              college: 'SVYASA',
              branch: 'Computer Science & Engineering',
              semester: 3,
              bio: 'BrainSync Student Member',
              role: 'student',
              is_banned: false,
              created_at: '2026-11-26T09:39:43.983Z',
            });
          }
          this.data.profiles = this.data.users;
        }

        // Clean any obsolete demo references from groups, api_keys, webhooks
        if (Array.isArray(this.data.groups)) {
          this.data.groups = this.data.groups.filter((g) => !g.creator_id?.startsWith('u-'));
        }
        if (Array.isArray(this.data.api_keys)) {
          this.data.api_keys = this.data.api_keys.filter((k) => !k.user_id?.startsWith('u-'));
        }
        if (Array.isArray(this.data.webhooks)) {
          this.data.webhooks = this.data.webhooks.filter((w) => !w.user_id?.startsWith('u-'));
        }
        if (Array.isArray(this.data.resources)) {
          this.data.resources = this.data.resources.filter((r) => !r.uploader_id?.startsWith('u-'));
        }

        // Ensure all 19 tables exist
        const requiredTables = [
          'profiles', 'groups', 'group_members', 'group_invitations',
          'group_join_requests', 'resources', 'resource_votes', 'chat_messages',
          'discussions', 'discussion_replies', 'group_pomodoro_state',
          'study_sessions', 'session_rsvps', 'notifications', 'reports',
          'audit_logs', 'api_keys', 'webhooks', 'webhook_deliveries',
        ];
        for (const tbl of requiredTables) {
          if (!this.data[tbl]) this.data[tbl] = [];
        }

        this.save();
      } else {
        this.data = generateInitialData();
        this.save();
      }
    } catch (err) {
      console.error('Failed to load database, initializing with genuine user:', err.message);
      this.data = generateInitialData();
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database file:', err.message);
    }
  }

  isUsingSupabase() {
    return isSupabaseConfigured();
  }

  table(name) {
    const canonicalName = name === 'users' ? 'profiles' : name;
    if (!this.data[canonicalName]) {
      this.data[canonicalName] = [];
      this.save();
    }
    const collection = this.data[canonicalName];
    const self = this;

    return {
      find(predicate = () => true) {
        return collection.filter(predicate);
      },
      findById(id) {
        return collection.find((item) => item.id === id) || null;
      },
      findOne(predicate) {
        return collection.find(predicate) || null;
      },
      insert(record) {
        const newRecord = {
          id: record.id || crypto.randomUUID(),
          created_at: record.created_at || new Date().toISOString(),
          ...record,
        };
        collection.push(newRecord);
        self.save();

        // If Supabase is configured, write asynchronously in background
        if (self.isUsingSupabase()) {
          supabaseAdmin
            .from(canonicalName)
            .insert([newRecord])
            .then(({ error }) => {
              if (error) console.error(`[Supabase Async Insert Error - ${canonicalName}]:`, error.message);
            })
            .catch((e) => console.error(`[Supabase Insert Network Exception]:`, e.message));
        }

        return newRecord;
      },
      update(id, updates) {
        const index = collection.findIndex((item) => item.id === id);
        if (index === -1) return null;
        collection[index] = {
          ...collection[index],
          ...updates,
          updated_at: new Date().toISOString(),
        };
        self.save();

        if (self.isUsingSupabase()) {
          supabaseAdmin
            .from(canonicalName)
            .update(updates)
            .eq('id', id)
            .then(({ error }) => {
              if (error) console.error(`[Supabase Async Update Error - ${canonicalName}]:`, error.message);
            })
            .catch((e) => console.error(`[Supabase Update Network Exception]:`, e.message));
        }

        return collection[index];
      },
      updateWhere(predicate, updates) {
        let count = 0;
        collection.forEach((item, index) => {
          if (predicate(item)) {
            collection[index] = {
              ...item,
              ...updates,
              updated_at: new Date().toISOString(),
            };
            count++;
          }
        });
        if (count > 0) self.save();
        return count;
      },
      delete(id) {
        const index = collection.findIndex((item) => item.id === id);
        if (index === -1) return false;
        collection.splice(index, 1);
        self.save();

        if (self.isUsingSupabase()) {
          supabaseAdmin
            .from(canonicalName)
            .delete()
            .eq('id', id)
            .then(({ error }) => {
              if (error) console.error(`[Supabase Async Delete Error - ${canonicalName}]:`, error.message);
            })
            .catch((e) => console.error(`[Supabase Delete Network Exception]:`, e.message));
        }

        return true;
      },
      deleteWhere(predicate) {
        const initialLength = collection.length;
        const remaining = collection.filter((item) => !predicate(item));
        self.data[canonicalName] = remaining;
        self.save();
        return initialLength - remaining.length;
      },
      count(predicate = () => true) {
        return collection.filter(predicate).length;
      },
    };
  }
}

export const db = new DatabaseManager();
export default db;
