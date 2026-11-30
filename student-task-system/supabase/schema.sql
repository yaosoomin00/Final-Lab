CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id UUID NOT NULL
    REFERENCES auth.users(id) ON DELETE CASCADE,

  title TEXT NOT NULL
    CHECK (char_length(trim(title)) BETWEEN 1 AND 100),

  description TEXT DEFAULT ''
    CHECK (char_length(description) <= 1000),

  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),

  completed BOOLEAN NOT NULL DEFAULT FALSE,

  due_date DATE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX tasks_user_id_idx
ON public.tasks(user_id);

-- Enable Row Level Security

ALTER TABLE public.tasks
ENABLE ROW LEVEL SECURITY;

-- Allow students to read their own tasks

CREATE POLICY "Students can read own tasks"
ON public.tasks
FOR SELECT
TO authenticated
USING ((SELECT auth.uid()) = user_id);

-- Restrict direct database modifications

REVOKE ALL ON TABLE public.tasks
FROM anon, authenticated;

GRANT SELECT ON TABLE public.tasks
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.tasks
TO service_role;

-- Enable real-time updates

ALTER PUBLICATION supabase_realtime
ADD TABLE public.tasks;