-- Club messages for group chat
CREATE TABLE public.club_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    sender_id uuid NOT NULL,
    content text NOT NULL,
    message_type text NOT NULL DEFAULT 'message',
    is_announcement boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Club discussion threads
CREATE TABLE public.club_discussions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    author_id uuid NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    is_pinned boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Discussion replies
CREATE TABLE public.club_discussion_replies (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    discussion_id uuid NOT NULL REFERENCES public.club_discussions(id) ON DELETE CASCADE,
    author_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Club events
CREATE TABLE public.club_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    creator_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    event_date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    location text,
    event_type text NOT NULL DEFAULT 'general',
    max_attendees integer,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Event RSVPs
CREATE TABLE public.club_event_rsvps (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id uuid NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    status text NOT NULL DEFAULT 'going',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(event_id, user_id)
);

-- Club polls
CREATE TABLE public.club_polls (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    creator_id uuid NOT NULL,
    question text NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    ends_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Poll options
CREATE TABLE public.club_poll_options (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id uuid NOT NULL REFERENCES public.club_polls(id) ON DELETE CASCADE,
    option_text text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Poll votes
CREATE TABLE public.club_poll_votes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    option_id uuid NOT NULL REFERENCES public.club_poll_options(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(option_id, user_id)
);

-- Member activity tracking
CREATE TABLE public.club_member_activity (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    user_id uuid NOT NULL,
    activity_type text NOT NULL,
    activity_data jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.club_messages;

-- Enable RLS
ALTER TABLE public.club_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_discussion_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_member_activity ENABLE ROW LEVEL SECURITY;

-- RLS Policies for club_messages
CREATE POLICY "Club members can view messages" ON public.club_messages
FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_messages.club_id AND user_id = auth.uid())
);

CREATE POLICY "Club members can send messages" ON public.club_messages
FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_messages.club_id AND user_id = auth.uid())
);

CREATE POLICY "Admins can send announcements" ON public.club_messages
FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    is_announcement = true AND
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_messages.club_id AND user_id = auth.uid() AND role = 'admin')
);

-- RLS Policies for discussions
CREATE POLICY "Club members can view discussions" ON public.club_discussions
FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_discussions.club_id AND user_id = auth.uid())
);

CREATE POLICY "Club members can create discussions" ON public.club_discussions
FOR INSERT WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_discussions.club_id AND user_id = auth.uid())
);

CREATE POLICY "Authors can update discussions" ON public.club_discussions
FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete discussions" ON public.club_discussions
FOR DELETE USING (auth.uid() = author_id);

-- RLS Policies for discussion replies
CREATE POLICY "Club members can view replies" ON public.club_discussion_replies
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.club_discussions d
        JOIN public.club_members m ON m.club_id = d.club_id
        WHERE d.id = club_discussion_replies.discussion_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Club members can create replies" ON public.club_discussion_replies
FOR INSERT WITH CHECK (
    auth.uid() = author_id AND
    EXISTS (
        SELECT 1 FROM public.club_discussions d
        JOIN public.club_members m ON m.club_id = d.club_id
        WHERE d.id = discussion_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Authors can delete replies" ON public.club_discussion_replies
FOR DELETE USING (auth.uid() = author_id);

-- RLS Policies for events
CREATE POLICY "Club members can view events" ON public.club_events
FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_events.club_id AND user_id = auth.uid())
);

CREATE POLICY "Club members can create events" ON public.club_events
FOR INSERT WITH CHECK (
    auth.uid() = creator_id AND
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_events.club_id AND user_id = auth.uid())
);

CREATE POLICY "Creators can update events" ON public.club_events
FOR UPDATE USING (auth.uid() = creator_id);

CREATE POLICY "Creators can delete events" ON public.club_events
FOR DELETE USING (auth.uid() = creator_id);

-- RLS Policies for RSVPs
CREATE POLICY "Club members can view RSVPs" ON public.club_event_rsvps
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.club_events e
        JOIN public.club_members m ON m.club_id = e.club_id
        WHERE e.id = club_event_rsvps.event_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Users can RSVP" ON public.club_event_rsvps
FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
        SELECT 1 FROM public.club_events e
        JOIN public.club_members m ON m.club_id = e.club_id
        WHERE e.id = event_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Users can update their RSVP" ON public.club_event_rsvps
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their RSVP" ON public.club_event_rsvps
FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for polls
CREATE POLICY "Club members can view polls" ON public.club_polls
FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_polls.club_id AND user_id = auth.uid())
);

CREATE POLICY "Club members can create polls" ON public.club_polls
FOR INSERT WITH CHECK (
    auth.uid() = creator_id AND
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_polls.club_id AND user_id = auth.uid())
);

CREATE POLICY "Creators can update polls" ON public.club_polls
FOR UPDATE USING (auth.uid() = creator_id);

-- RLS Policies for poll options
CREATE POLICY "Club members can view poll options" ON public.club_poll_options
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.club_polls p
        JOIN public.club_members m ON m.club_id = p.club_id
        WHERE p.id = club_poll_options.poll_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Poll creators can add options" ON public.club_poll_options
FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.club_polls p
        WHERE p.id = poll_id AND p.creator_id = auth.uid()
    )
);

-- RLS Policies for poll votes
CREATE POLICY "Club members can view votes" ON public.club_poll_votes
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.club_poll_options o
        JOIN public.club_polls p ON p.id = o.poll_id
        JOIN public.club_members m ON m.club_id = p.club_id
        WHERE o.id = club_poll_votes.option_id AND m.user_id = auth.uid()
    )
);

CREATE POLICY "Club members can vote" ON public.club_poll_votes
FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
        SELECT 1 FROM public.club_poll_options o
        JOIN public.club_polls p ON p.id = o.poll_id
        JOIN public.club_members m ON m.club_id = p.club_id
        WHERE o.id = option_id AND m.user_id = auth.uid() AND p.is_active = true
    )
);

CREATE POLICY "Users can change vote" ON public.club_poll_votes
FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for activity tracking
CREATE POLICY "Club members can view activity" ON public.club_member_activity
FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.club_members WHERE club_id = club_member_activity.club_id AND user_id = auth.uid())
);

CREATE POLICY "System can insert activity" ON public.club_member_activity
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Add updated_at trigger for discussions
CREATE TRIGGER update_club_discussions_updated_at
BEFORE UPDATE ON public.club_discussions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();