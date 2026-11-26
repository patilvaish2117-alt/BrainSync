-- ==============================================================================
-- BrainSync Database Migration: 001_initial_schema.sql
-- Description: Complete initial schema with 16 tables, composite foreign keys,
--              partial unique indexes, triggers, and Row Level Security (RLS).
-- Target: Supabase PostgreSQL (PostgreSQL 15+)
-- ==============================================================================

-- Enable UUID extension if not already present
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. HELPER FUNCTIONS FOR ROW LEVEL SECURITY (Prevents RLS Recursion)
-- ==============================================================================

-- Check if a user has platform-level admin privileges
CREATE OR REPLACE FUNCTION public.is_platform_admin(lookup_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = lookup_user_id AND role = 'admin' AND is_banned = FALSE
  );
END;
$$;

-- Check if a user is an active member of a study group
CREATE OR REPLACE FUNCTION public.is_group_member(lookup_group_id UUID, lookup_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = lookup_group_id AND user_id = lookup_user_id
  );
END;
$$;

-- Check if a user has admin privileges in a specific study group
CREATE OR REPLACE FUNCTION public.is_group_admin(lookup_group_id UUID, lookup_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = lookup_group_id AND user_id = lookup_user_id AND role = 'admin'
  );
END;
$$;

-- ==============================================================================
-- 2. TABLE DEFINITIONS (All 16 Approved Tables)
-- ==============================================================================

-- Table 1: Profiles
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    college VARCHAR(200),
    branch VARCHAR(100),
    semester SMALLINT CHECK (semester BETWEEN 1 AND 12),
    bio TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 2: Groups
CREATE TABLE public.groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    description TEXT,
    subject VARCHAR(100) NOT NULL,
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    invite_code VARCHAR(16) UNIQUE NOT NULL,
    creator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 3: Group Members
CREATE TABLE public.group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_group_member UNIQUE (group_id, user_id)
);

-- Table 4: Group Invitations (Direct Invites)
CREATE TABLE public.group_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    inviter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    invitee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 5: Group Join Requests (Private Group Requests)
CREATE TABLE public.group_join_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    message TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 6: Academic Resources
CREATE TABLE public.resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    subject VARCHAR(100) NOT NULL,
    semester SMALLINT CHECK (semester BETWEEN 1 AND 12),
    resource_type VARCHAR(50) NOT NULL CHECK (resource_type IN ('notes', 'past_paper', 'cheatsheet', 'book', 'assignment')),
    storage_path TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size > 0),
    file_mime_type VARCHAR(100) NOT NULL,
    uploader_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
    download_count INT NOT NULL DEFAULT 0 CHECK (download_count >= 0),
    upvotes_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 7: Resource Votes
CREATE TABLE public.resource_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vote_type SMALLINT NOT NULL CHECK (vote_type IN (1, -1)),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_resource_user_vote UNIQUE (resource_id, user_id)
);

-- Table 8: Chat Messages
CREATE TABLE public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    message TEXT NOT NULL,
    attachment_url TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 9: Discussions & Q&A
CREATE TABLE public.discussions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    accepted_reply_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 10: Discussion Replies
CREATE TABLE public.discussion_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discussion_id UUID NOT NULL REFERENCES public.discussions(id) ON DELETE CASCADE,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_reply_discussion UNIQUE (id, discussion_id)
);

-- Composite Foreign Key: Guarantees that accepted_reply_id strictly belongs to the SAME discussion
-- Uses PostgreSQL 15+ column-list ON DELETE SET NULL so only accepted_reply_id is set to NULL
ALTER TABLE public.discussions
ADD CONSTRAINT fk_discussions_accepted_reply_composite
FOREIGN KEY (accepted_reply_id, id)
REFERENCES public.discussion_replies(id, discussion_id)
ON DELETE SET NULL (accepted_reply_id);

-- Table 11: Synchronized Group Pomodoro State
CREATE TABLE public.group_pomodoro_state (
    group_id UUID PRIMARY KEY REFERENCES public.groups(id) ON DELETE CASCADE,
    host_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    mode VARCHAR(10) NOT NULL DEFAULT 'study' CHECK (mode IN ('study', 'break')),
    duration_seconds INT NOT NULL DEFAULT 1500 CHECK (duration_seconds > 0),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_running BOOLEAN NOT NULL DEFAULT FALSE,
    cycle_count INT NOT NULL DEFAULT 1 CHECK (cycle_count >= 1),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 12: Study Sessions
CREATE TABLE public.study_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    creator_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    scheduled_start TIMESTAMPTZ NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
    meeting_link TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 13: Session RSVPs
CREATE TABLE public.session_rsvps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'going' CHECK (status IN ('going', 'interested')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_user_rsvp UNIQUE (session_id, user_id)
);

-- Table 14: In-App Notifications
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'group_invite', 'join_request', 'join_approved', 'join_rejected',
        'new_reply', 'solution_accepted', 'session_reminder',
        'resource_upvote', 'report_resolved', 'admin_notice'
    )),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table 15: Reports & Moderation
CREATE TABLE public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('user', 'group', 'resource', 'discussion')),
    target_id UUID NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
    reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- Table 16: Platform Admin Audit Logs
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id UUID,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 3. INDEXES & PARTIAL UNIQUE CONSTRAINTS
-- ==============================================================================

-- Partial Unique Index: Only ONE active pending invitation per group & invitee
CREATE UNIQUE INDEX idx_uq_pending_invitation 
ON public.group_invitations(group_id, invitee_id) 
WHERE status = 'pending';

-- Partial Unique Index: Only ONE active pending join request per group & user
CREATE UNIQUE INDEX idx_uq_pending_join_request 
ON public.group_join_requests(group_id, user_id) 
WHERE status = 'pending';

-- Frequently Queried Foreign Keys & Common Filter Indexes
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_groups_subject ON public.groups(subject);
CREATE INDEX idx_groups_creator ON public.groups(creator_id);
CREATE INDEX idx_group_members_user ON public.group_members(user_id);
CREATE INDEX idx_group_members_group ON public.group_members(group_id);
CREATE INDEX idx_resources_group ON public.resources(group_id);
CREATE INDEX idx_resources_uploader ON public.resources(uploader_id);
CREATE INDEX idx_resources_subject ON public.resources(subject);
CREATE INDEX idx_resources_semester ON public.resources(semester);
CREATE INDEX idx_resources_upvotes ON public.resources(upvotes_count DESC);
CREATE INDEX idx_chat_messages_history ON public.chat_messages(group_id, created_at DESC);
CREATE INDEX idx_discussions_group ON public.discussions(group_id, created_at DESC);
CREATE INDEX idx_discussion_replies_parent ON public.discussion_replies(discussion_id, created_at ASC);
CREATE INDEX idx_study_sessions_group_time ON public.study_sessions(group_id, scheduled_start);
CREATE INDEX idx_session_rsvps_session ON public.session_rsvps(session_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_reports_status ON public.reports(status, created_at DESC);
CREATE INDEX idx_audit_logs_timeline ON public.audit_logs(created_at DESC);

-- ==============================================================================
-- 4. DATABASE TRIGGERS & CONSISTENCY FUNCTIONS
-- ==============================================================================

-- 4.1. Automatic Profile Creation on Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', pg_catalog.split_part(NEW.email, '@', 1)),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4.2. Prevent Ordinary Users from Self-Promoting to Admin or Unbanning
CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_platform_admin(auth.uid()) THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: Ordinary students cannot modify platform role assignments.';
    END IF;
    IF NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
      RAISE EXCEPTION 'Unauthorized: Ordinary students cannot alter moderation or ban status.';
    END IF;
  END IF;
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_protect_profile_privileges
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileges();

-- 4.3. Atomic Resource Upvotes Count Maintenance
CREATE OR REPLACE FUNCTION public.sync_resource_upvotes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.resources
  SET upvotes_count = COALESCE((
    SELECT pg_catalog.sum(vote_type)
    FROM public.resource_votes
    WHERE resource_id = COALESCE(NEW.resource_id, OLD.resource_id)
  ), 0)
  WHERE id = COALESCE(NEW.resource_id, OLD.resource_id);
  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_sync_resource_upvotes
AFTER INSERT OR UPDATE OR DELETE ON public.resource_votes
FOR EACH ROW EXECUTE FUNCTION public.sync_resource_upvotes();

-- ==============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Enable RLS across all 16 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_join_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_pomodoro_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 5.1. Profiles Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "profiles_select_authenticated"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "profiles_update_self_or_admin"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid() OR public.is_platform_admin(auth.uid()))
WITH CHECK (id = auth.uid() OR public.is_platform_admin(auth.uid()));

-- ------------------------------------------------------------------------------
-- 5.2. Groups Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "groups_select_accessible"
ON public.groups FOR SELECT
TO authenticated
USING (
  is_private = FALSE 
  OR public.is_group_member(id, auth.uid()) 
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "groups_insert_authenticated"
ON public.groups FOR INSERT
TO authenticated
WITH CHECK (creator_id = auth.uid());

CREATE POLICY "groups_update_admin"
ON public.groups FOR UPDATE
TO authenticated
USING (
  public.is_group_admin(id, auth.uid()) 
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "groups_delete_creator_or_admin"
ON public.groups FOR DELETE
TO authenticated
USING (
  creator_id = auth.uid() 
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.3. Group Members Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "group_members_select_accessible"
ON public.group_members FOR SELECT
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid()) 
  OR (SELECT is_private FROM public.groups WHERE id = group_id) = FALSE
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "group_members_insert_authorized"
ON public.group_members FOR INSERT
TO authenticated
WITH CHECK (
  (
    user_id = auth.uid() 
    AND role = 'member' 
    AND (SELECT is_private FROM public.groups WHERE id = group_id) = FALSE
  )
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "group_members_delete_self_or_admin"
ON public.group_members FOR DELETE
TO authenticated
USING (
  user_id = auth.uid() 
  OR public.is_group_admin(group_id, auth.uid()) 
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.4. Group Invitations Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "group_invitations_select"
ON public.group_invitations FOR SELECT
TO authenticated
USING (
  invitee_id = auth.uid()
  OR inviter_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "group_invitations_insert"
ON public.group_invitations FOR INSERT
TO authenticated
WITH CHECK (
  inviter_id = auth.uid() 
  AND (public.is_group_admin(group_id, auth.uid()) OR public.is_platform_admin(auth.uid()))
);

CREATE POLICY "group_invitations_update"
ON public.group_invitations FOR UPDATE
TO authenticated
USING (
  invitee_id = auth.uid() 
  OR public.is_group_admin(group_id, auth.uid()) 
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.5. Group Join Requests Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "group_join_requests_select"
ON public.group_join_requests FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "group_join_requests_insert"
ON public.group_join_requests FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "group_join_requests_update"
ON public.group_join_requests FOR UPDATE
TO authenticated
USING (
  public.is_group_admin(group_id, auth.uid()) 
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.6. Academic Resources Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "resources_select_accessible"
ON public.resources FOR SELECT
TO authenticated
USING (
  group_id IS NULL
  OR public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "resources_insert_authorized"
ON public.resources FOR INSERT
TO authenticated
WITH CHECK (
  uploader_id = auth.uid()
  AND (group_id IS NULL OR public.is_group_member(group_id, auth.uid()))
);

CREATE POLICY "resources_update_owner_or_admin"
ON public.resources FOR UPDATE
TO authenticated
USING (
  uploader_id = auth.uid()
  OR (group_id IS NOT NULL AND public.is_group_admin(group_id, auth.uid()))
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "resources_delete_owner_or_admin"
ON public.resources FOR DELETE
TO authenticated
USING (
  uploader_id = auth.uid()
  OR (group_id IS NOT NULL AND public.is_group_admin(group_id, auth.uid()))
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.7. Resource Votes Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "resource_votes_select"
ON public.resource_votes FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "resource_votes_insert_self"
ON public.resource_votes FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND (
    (SELECT group_id FROM public.resources WHERE id = resource_id) IS NULL
    OR public.is_group_member((SELECT group_id FROM public.resources WHERE id = resource_id), auth.uid())
    OR public.is_platform_admin(auth.uid())
  )
);

CREATE POLICY "resource_votes_update_self"
ON public.resource_votes FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "resource_votes_delete_self"
ON public.resource_votes FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 5.8. Chat Messages Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "chat_messages_select_members"
ON public.chat_messages FOR SELECT
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "chat_messages_insert_members"
ON public.chat_messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND public.is_group_member(group_id, auth.uid())
);

CREATE POLICY "chat_messages_update_owner_or_admin"
ON public.chat_messages FOR UPDATE
TO authenticated
USING (
  sender_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.9. Discussions Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "discussions_select_members"
ON public.discussions FOR SELECT
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "discussions_insert_members"
ON public.discussions FOR INSERT
TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND public.is_group_member(group_id, auth.uid())
);

CREATE POLICY "discussions_update_author_or_admin"
ON public.discussions FOR UPDATE
TO authenticated
USING (
  author_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "discussions_delete_author_or_admin"
ON public.discussions FOR DELETE
TO authenticated
USING (
  author_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.10. Discussion Replies Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "discussion_replies_select_members"
ON public.discussion_replies FOR SELECT
TO authenticated
USING (
  public.is_group_member(
    (SELECT group_id FROM public.discussions WHERE id = discussion_id),
    auth.uid()
  )
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "discussion_replies_insert_members"
ON public.discussion_replies FOR INSERT
TO authenticated
WITH CHECK (
  author_id = auth.uid()
  AND public.is_group_member(
    (SELECT group_id FROM public.discussions WHERE id = discussion_id),
    auth.uid()
  )
);

CREATE POLICY "discussion_replies_update_author_or_admin"
ON public.discussion_replies FOR UPDATE
TO authenticated
USING (
  author_id = auth.uid()
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "discussion_replies_delete_author_or_admin"
ON public.discussion_replies FOR DELETE
TO authenticated
USING (
  author_id = auth.uid()
  OR public.is_group_admin(
    (SELECT group_id FROM public.discussions WHERE id = discussion_id),
    auth.uid()
  )
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.11. Group Pomodoro State Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "pomodoro_select_members"
ON public.group_pomodoro_state FOR SELECT
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "pomodoro_upsert_members"
ON public.group_pomodoro_state FOR ALL
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
)
WITH CHECK (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.12. Study Sessions Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "study_sessions_select_members"
ON public.study_sessions FOR SELECT
TO authenticated
USING (
  public.is_group_member(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "study_sessions_insert_members"
ON public.study_sessions FOR INSERT
TO authenticated
WITH CHECK (
  creator_id = auth.uid()
  AND public.is_group_member(group_id, auth.uid())
);

CREATE POLICY "study_sessions_update_creator_or_admin"
ON public.study_sessions FOR UPDATE
TO authenticated
USING (
  creator_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "study_sessions_delete_creator_or_admin"
ON public.study_sessions FOR DELETE
TO authenticated
USING (
  creator_id = auth.uid()
  OR public.is_group_admin(group_id, auth.uid())
  OR public.is_platform_admin(auth.uid())
);

-- ------------------------------------------------------------------------------
-- 5.13. Session RSVPs Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "session_rsvps_select_all"
ON public.session_rsvps FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "session_rsvps_insert_self"
ON public.session_rsvps FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "session_rsvps_update_self"
ON public.session_rsvps FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "session_rsvps_delete_self"
ON public.session_rsvps FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 5.14. Notifications Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "notifications_select_self"
ON public.notifications FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "notifications_update_self"
ON public.notifications FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- 5.15. Reports Policies
-- ------------------------------------------------------------------------------
CREATE POLICY "reports_select_reporter_or_admin"
ON public.reports FOR SELECT
TO authenticated
USING (
  reporter_id = auth.uid()
  OR public.is_platform_admin(auth.uid())
);

CREATE POLICY "reports_insert_self"
ON public.reports FOR INSERT
TO authenticated
WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "reports_update_admin"
ON public.reports FOR UPDATE
TO authenticated
USING (public.is_platform_admin(auth.uid()))
WITH CHECK (public.is_platform_admin(auth.uid()));

-- ------------------------------------------------------------------------------
-- 5.16. Audit Logs Policies (Strictly Admin Access Only)
-- ------------------------------------------------------------------------------
CREATE POLICY "audit_logs_select_admin"
ON public.audit_logs FOR SELECT
TO authenticated
USING (public.is_platform_admin(auth.uid()));

CREATE POLICY "audit_logs_insert_admin"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (public.is_platform_admin(auth.uid()));
