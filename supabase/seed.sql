-- PlacePilot Seed Template
-- Replace 'your.email@gmail.com' with your authorised Google account email and run in Supabase SQL Editor.

INSERT INTO public.authorised_users (email, is_active, notes)
VALUES ('titusathul8@gmail.com', true, 'Primary PlacePilot owner')
ON CONFLICT (email) DO UPDATE SET is_active = true;
