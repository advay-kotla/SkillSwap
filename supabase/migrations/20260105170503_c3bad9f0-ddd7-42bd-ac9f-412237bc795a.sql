-- Add date_of_birth and privacy settings to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS date_of_birth date,
ADD COLUMN IF NOT EXISTS privacy_settings jsonb DEFAULT '{"show_full_name": true, "show_location": true, "show_avatar": true, "allow_messages_from": "everyone"}'::jsonb;

-- Create achievements table
CREATE TABLE public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  badge_color text NOT NULL DEFAULT 'primary',
  requirement_type text NOT NULL, -- 'sessions_completed', 'sessions_taught', 'reviews_given', 'clubs_joined', 'skills_added'
  requirement_value integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create user_achievements table
CREATE TABLE public.user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Create clubs table
CREATE TABLE public.clubs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  skill_focus text NOT NULL,
  creator_id uuid NOT NULL,
  max_members integer DEFAULT 20,
  is_public boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create club_members table
CREATE TABLE public.club_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member', -- 'admin', 'moderator', 'member'
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(club_id, user_id)
);

-- Create calendar_events table for syncing with school calendars
CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  event_type text NOT NULL DEFAULT 'personal', -- 'session', 'club', 'personal'
  related_id uuid, -- session_id or club_id
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

-- Achievements RLS (everyone can view, only system can insert)
CREATE POLICY "Achievements are viewable by everyone" ON public.achievements FOR SELECT USING (true);

-- User achievements RLS
CREATE POLICY "Users can view all achievements" ON public.user_achievements FOR SELECT USING (true);
CREATE POLICY "System can insert achievements" ON public.user_achievements FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Clubs RLS
CREATE POLICY "Public clubs are viewable by everyone" ON public.clubs FOR SELECT USING (is_public = true OR creator_id = auth.uid());
CREATE POLICY "Users can create clubs" ON public.clubs FOR INSERT WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Creators can update their clubs" ON public.clubs FOR UPDATE USING (auth.uid() = creator_id);
CREATE POLICY "Creators can delete their clubs" ON public.clubs FOR DELETE USING (auth.uid() = creator_id);

-- Club members RLS
CREATE POLICY "Club members are viewable" ON public.club_members FOR SELECT USING (true);
CREATE POLICY "Users can join clubs" ON public.club_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave clubs" ON public.club_members FOR DELETE USING (auth.uid() = user_id);

-- Calendar events RLS
CREATE POLICY "Users can view their own events" ON public.calendar_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own events" ON public.calendar_events FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own events" ON public.calendar_events FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own events" ON public.calendar_events FOR DELETE USING (auth.uid() = user_id);

-- Insert default achievements
INSERT INTO public.achievements (name, description, icon, badge_color, requirement_type, requirement_value) VALUES
('First Steps', 'Complete your first learning session', 'footprints', 'primary', 'sessions_completed', 1),
('Eager Learner', 'Complete 5 learning sessions', 'book-open', 'secondary', 'sessions_completed', 5),
('Knowledge Seeker', 'Complete 10 learning sessions', 'graduation-cap', 'accent', 'sessions_completed', 10),
('First Lesson', 'Teach your first session', 'presentation', 'teal', 'sessions_taught', 1),
('Rising Teacher', 'Teach 5 sessions', 'star', 'primary', 'sessions_taught', 5),
('Master Tutor', 'Teach 25 sessions', 'crown', 'secondary', 'sessions_taught', 25),
('Helpful Reviewer', 'Leave your first review', 'message-square', 'accent', 'reviews_given', 1),
('Feedback Champion', 'Leave 10 reviews', 'award', 'teal', 'reviews_given', 10),
('Social Butterfly', 'Join your first club', 'users', 'primary', 'clubs_joined', 1),
('Community Leader', 'Join 5 clubs', 'heart', 'secondary', 'clubs_joined', 5),
('Skill Collector', 'Add 5 skills to your profile', 'layers', 'accent', 'skills_added', 5),
('Skill Master', 'Add 10 skills to your profile', 'sparkles', 'teal', 'skills_added', 10);

-- Add trigger for updated_at on clubs
CREATE TRIGGER update_clubs_updated_at
BEFORE UPDATE ON public.clubs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();