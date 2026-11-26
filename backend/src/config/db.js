import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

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

// Initial seed data generator
const generateInitialData = () => {
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync('student123', salt);
  const adminPasswordHash = bcrypt.hashSync('admin123', salt);

  const adminUser = {
    id: 'u-admin-1',
    email: 'admin@brainsync.edu',
    passwordHash: adminPasswordHash,
    full_name: 'Dr. Sarah Mitchell',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    college: 'MIT College of Engineering',
    branch: 'Computer Science & Engineering',
    semester: 8,
    bio: 'Platform Administrator & Faculty Coordinator. Focused on collaborative learning.',
    role: 'admin',
    is_banned: false,
    created_at: new Date('2026-01-10').toISOString(),
  };

  const student1 = {
    id: 'u-student-1',
    email: 'aarav@brainsync.edu',
    passwordHash: passwordHash,
    full_name: 'Aarav Sharma',
    avatar_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
    college: 'IIT Delhi',
    branch: 'Computer Science',
    semester: 6,
    bio: 'Passionate about Operating Systems, Algorithms, and Cloud Systems.',
    role: 'student',
    is_banned: false,
    created_at: new Date('2026-01-15').toISOString(),
  };

  const student2 = {
    id: 'u-student-2',
    email: 'vaishnavi@brainsync.edu',
    passwordHash: passwordHash,
    full_name: 'Vaishnavi Patil',
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    college: 'VJTI Mumbai',
    branch: 'Information Technology',
    semester: 6,
    bio: 'Machine Learning enthusiast, distributed databases explorer.',
    role: 'student',
    is_banned: false,
    created_at: new Date('2026-01-18').toISOString(),
  };

  const student3 = {
    id: 'u-student-3',
    email: 'rohan@brainsync.edu',
    passwordHash: passwordHash,
    full_name: 'Rohan Mehta',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    college: 'BITS Pilani',
    branch: 'Electrical & Electronics',
    semester: 4,
    bio: 'Embedded systems, microprocessors and signal processing nerd.',
    role: 'student',
    is_banned: false,
    created_at: new Date('2026-02-01').toISOString(),
  };

  const groups = [
    {
      id: 'g-os-101',
      name: 'CS301 - Operating Systems Deep Dive',
      description: 'Study group covering Process Synchronization, Memory Management, Linux Kernels and XV6 implementation.',
      subject: 'Operating Systems',
      is_private: false,
      invite_code: 'OSDEEP301',
      creator_id: 'u-student-1',
      avatar_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=150',
      created_at: new Date('2026-02-05').toISOString(),
    },
    {
      id: 'g-ml-202',
      name: 'CS450 - Machine Learning & Deep Learning',
      description: 'Mathematics for ML, Neural Networks, PyTorch projects and interview prep.',
      subject: 'Machine Learning',
      is_private: false,
      invite_code: 'MLMATH450',
      creator_id: 'u-student-2',
      avatar_url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=150',
      created_at: new Date('2026-02-10').toISOString(),
    },
    {
      id: 'g-ds-303',
      name: 'CS502 - Distributed Systems Architecture',
      description: 'Private research and study group for Raft Consensus, MapReduce, and Microservices architecture.',
      subject: 'Distributed Systems',
      is_private: true,
      invite_code: 'DIST502S',
      creator_id: 'u-student-1',
      avatar_url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=150',
      created_at: new Date('2026-02-12').toISOString(),
    },
  ];

  const group_members = [
    { id: 'gm-1', group_id: 'g-os-101', user_id: 'u-student-1', role: 'admin', joined_at: new Date('2026-02-05').toISOString() },
    { id: 'gm-2', group_id: 'g-os-101', user_id: 'u-student-2', role: 'member', joined_at: new Date('2026-02-06').toISOString() },
    { id: 'gm-3', group_id: 'g-os-101', user_id: 'u-student-3', role: 'member', joined_at: new Date('2026-02-07').toISOString() },
    { id: 'gm-4', group_id: 'g-ml-202', user_id: 'u-student-2', role: 'admin', joined_at: new Date('2026-02-10').toISOString() },
    { id: 'gm-5', group_id: 'g-ml-202', user_id: 'u-student-1', role: 'member', joined_at: new Date('2026-02-11').toISOString() },
    { id: 'gm-6', group_id: 'g-ds-303', user_id: 'u-student-1', role: 'admin', joined_at: new Date('2026-02-12').toISOString() },
  ];

  const resources = [
    {
      id: 'res-1',
      title: 'Virtual Memory & Page Replacement Cheat Sheet',
      description: 'Concise 6-page summary covering LRU, FIFO, Clock algorithms, TLB translation and numerical problems with step-by-step solutions.',
      subject: 'Operating Systems',
      semester: 6,
      resource_type: 'cheatsheet',
      storage_path: 'sample_virtual_memory_cheatsheet.pdf',
      file_url: '/uploads/sample_virtual_memory_cheatsheet.pdf',
      file_name: 'virtual_memory_cheatsheet.pdf',
      file_size: 1420500,
      file_mime_type: 'application/pdf',
      uploader_id: 'u-student-1',
      group_id: 'g-os-101',
      download_count: 42,
      upvotes_count: 18,
      created_at: new Date('2026-02-08').toISOString(),
    },
    {
      id: 'res-2',
      title: 'Neural Networks Backpropagation Derivation & Math Notes',
      description: 'Handwritten annotated notes deriving matrix calculus, gradient descent convergence and cross-entropy loss functions.',
      subject: 'Machine Learning',
      semester: 6,
      resource_type: 'notes',
      storage_path: 'sample_backprop_notes.pdf',
      file_url: '/uploads/sample_backprop_notes.pdf',
      file_name: 'backpropagation_notes.pdf',
      file_size: 2840000,
      file_mime_type: 'application/pdf',
      uploader_id: 'u-student-2',
      group_id: 'g-ml-202',
      download_count: 29,
      upvotes_count: 14,
      created_at: new Date('2026-02-14').toISOString(),
    },
    {
      id: 'res-3',
      title: 'Gate CS 2020-2025 Solved Past Question Papers',
      description: 'Compiled past exam question bank categorized by chapter with official answer keys and verified explanations.',
      subject: 'Computer Science',
      semester: 6,
      resource_type: 'past_paper',
      storage_path: 'sample_gate_papers.pdf',
      file_url: '/uploads/sample_gate_papers.pdf',
      file_name: 'gate_cs_solved_papers.pdf',
      file_size: 5120000,
      file_mime_type: 'application/pdf',
      uploader_id: 'u-student-3',
      group_id: null, // Global repository resource
      download_count: 85,
      upvotes_count: 36,
      created_at: new Date('2026-02-16').toISOString(),
    },
  ];

  const resource_votes = [
    { id: 'rv-1', resource_id: 'res-1', user_id: 'u-student-2', vote_type: 1, created_at: new Date().toISOString() },
    { id: 'rv-2', resource_id: 'res-1', user_id: 'u-student-3', vote_type: 1, created_at: new Date().toISOString() },
    { id: 'rv-3', resource_id: 'res-2', user_id: 'u-student-1', vote_type: 1, created_at: new Date().toISOString() },
  ];

  const chat_messages = [
    {
      id: 'cm-1',
      group_id: 'g-os-101',
      sender_id: 'u-student-1',
      message: 'Hey everyone! Welcome to the OS group. We are focusing on synchronization primitives this week.',
      attachment_url: null,
      is_deleted: false,
      created_at: new Date('2026-02-20T10:00:00Z').toISOString(),
    },
    {
      id: 'cm-2',
      group_id: 'g-os-101',
      sender_id: 'u-student-2',
      message: 'Awesome! Did anyone solve question 4 from Peterson algorithm assignment?',
      attachment_url: null,
      is_deleted: false,
      created_at: new Date('2026-02-20T10:05:00Z').toISOString(),
    },
    {
      id: 'cm-3',
      group_id: 'g-os-101',
      sender_id: 'u-student-3',
      message: 'Yes! You have to ensure memory barrier flags are set so compiler optimizations do not reorder instructions.',
      attachment_url: null,
      is_deleted: false,
      created_at: new Date('2026-02-20T10:12:00Z').toISOString(),
    },
  ];

  const discussions = [
    {
      id: 'd-1',
      group_id: 'g-os-101',
      author_id: 'u-student-2',
      title: 'How does Semaphores implementation differ between Linux kernel and User space POSIX?',
      content: 'I noticed sem_wait uses futex system call under the hood. Does kernel spin before sleeping or immediately context switch?',
      is_resolved: true,
      accepted_reply_id: 'dr-1',
      created_at: new Date('2026-02-21T14:30:00Z').toISOString(),
    },
  ];

  const discussion_replies = [
    {
      id: 'dr-1',
      discussion_id: 'd-1',
      author_id: 'u-student-1',
      content: 'In modern Linux (GLIBC NPTL), futex checks the atomic integer in user space first using atomic CAS. If uncontended, zero context switches occur! If contended, it falls into sys_futex with FUTEX_WAIT to put the thread on the kernel wait queue.',
      created_at: new Date('2026-02-21T15:10:00Z').toISOString(),
    },
  ];

  const group_pomodoro_state = [
    {
      group_id: 'g-os-101',
      host_id: 'u-student-1',
      mode: 'study',
      duration_seconds: 1500,
      started_at: new Date().toISOString(),
      is_running: false,
      cycle_count: 2,
      updated_at: new Date().toISOString(),
    },
    {
      group_id: 'g-ml-202',
      host_id: 'u-student-2',
      mode: 'study',
      duration_seconds: 1500,
      started_at: new Date().toISOString(),
      is_running: false,
      cycle_count: 1,
      updated_at: new Date().toISOString(),
    },
    {
      group_id: 'g-ds-303',
      host_id: 'u-student-1',
      mode: 'study',
      duration_seconds: 1500,
      started_at: new Date().toISOString(),
      is_running: false,
      cycle_count: 1,
      updated_at: new Date().toISOString(),
    },
  ];

  const study_sessions = [
    {
      id: 'ss-1',
      group_id: 'g-os-101',
      creator_id: 'u-student-1',
      title: 'Midterm Exam Review & Deadlock Practice Session',
      description: 'Solving Bankers algorithm and Resource Allocation Graphs together on Google Meet.',
      scheduled_start: new Date(Date.now() + 86400000 * 2).toISOString(), // 2 days from now
      duration_minutes: 90,
      meeting_link: 'https://meet.google.com/abc-defg-hij',
      status: 'upcoming',
      created_at: new Date('2026-02-22').toISOString(),
    },
  ];

  const session_rsvps = [
    { id: 'rsvp-1', session_id: 'ss-1', user_id: 'u-student-1', status: 'going', created_at: new Date().toISOString() },
    { id: 'rsvp-2', session_id: 'ss-1', user_id: 'u-student-2', status: 'going', created_at: new Date().toISOString() },
  ];

  const notifications = [
    {
      id: 'notif-1',
      user_id: 'u-student-2',
      actor_id: 'u-student-1',
      type: 'solution_accepted',
      title: 'Accepted Answer!',
      message: 'Aarav Sharma accepted your answer in CS301 - Operating Systems.',
      link: '/groups/g-os-101?tab=discussions',
      is_read: false,
      created_at: new Date('2026-02-21T15:30:00Z').toISOString(),
    },
    {
      id: 'notif-2',
      user_id: 'u-student-1',
      actor_id: 'u-student-2',
      type: 'resource_upvote',
      title: 'Resource Upvoted',
      message: 'Vaishnavi Patil upvoted your Virtual Memory Cheat Sheet.',
      link: '/resources/res-1',
      is_read: false,
      created_at: new Date('2026-02-22T08:00:00Z').toISOString(),
    },
  ];

  const reports = [
    {
      id: 'rep-1',
      reporter_id: 'u-student-3',
      target_type: 'resource',
      target_id: 'res-1',
      reason: 'Testing the reporting and moderation queue functionality.',
      status: 'pending',
      reviewer_id: null,
      resolution_notes: null,
      created_at: new Date('2026-02-24T12:00:00Z').toISOString(),
      resolved_at: null,
    },
  ];

  const audit_logs = [
    {
      id: 'aud-1',
      admin_id: 'u-admin-1',
      action: 'SYSTEM_INITIALIZATION',
      target_type: 'system',
      target_id: null,
      details: { message: 'BrainSync database initialized with seed academic data.' },
      ip_address: '127.0.0.1',
      created_at: new Date('2026-01-10').toISOString(),
    },
  ];

  return {
    users: [adminUser, student1, student2, student3],
    groups,
    group_members,
    group_invitations: [],
    group_join_requests: [],
    resources,
    resource_votes,
    chat_messages,
    discussions,
    discussion_replies,
    group_pomodoro_state,
    study_sessions,
    session_rsvps,
    notifications,
    reports,
    audit_logs,
  };
};

class LocalDatabase {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = generateInitialData();
        this.save();
      }
    } catch (err) {
      console.error('Failed to load local database, re-initializing default data:', err.message);
      this.data = generateInitialData();
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write local database file:', err.message);
    }
  }

  table(name) {
    if (!this.data[name]) {
      this.data[name] = [];
      this.save();
    }
    const collection = this.data[name];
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
          id: record.id || `rec-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
          created_at: record.created_at || new Date().toISOString(),
          ...record,
        };
        collection.push(newRecord);
        self.save();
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
        return collection[index];
      },
      updateWhere(predicate, updates) {
        let count = 0;
        collection.forEach((item, index) => {
          if (predicate(item)) {
            collection[index] = { ...item, ...updates, updated_at: new Date().toISOString() };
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
        return true;
      },
      deleteWhere(predicate) {
        const initialLength = collection.length;
        const remaining = collection.filter((item) => !predicate(item));
        self.data[name] = remaining;
        self.save();
        return initialLength - remaining.length;
      },
      count(predicate = () => true) {
        return collection.filter(predicate).length;
      },
    };
  }
}

export const db = new LocalDatabase();
export default db;
