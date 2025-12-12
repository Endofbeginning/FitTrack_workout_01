-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  height_cm NUMERIC,
  weight_kg NUMERIC,
  distance_unit TEXT NOT NULL DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi')),
  pace_unit TEXT NOT NULL DEFAULT 'min_per_km' CHECK (pace_unit IN ('min_per_km', 'min_per_mile')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create runs table
CREATE TABLE IF NOT EXISTS public.runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_sec INTEGER NOT NULL,
  distance_meters NUMERIC NOT NULL,
  avg_pace_sec_per_km NUMERIC NOT NULL,
  elevation_gain_meters NUMERIC,
  calories_estimate NUMERIC,
  perceived_effort INTEGER CHECK (perceived_effort >= 1 AND perceived_effort <= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create run_points table (GPS tracking points)
CREATE TABLE IF NOT EXISTS public.run_points (
  id BIGSERIAL PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES public.runs(id) ON DELETE CASCADE,
  sequence_index INTEGER NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  altitude NUMERIC,
  accuracy NUMERIC,
  speed NUMERIC,
  CONSTRAINT unique_run_sequence UNIQUE (run_id, sequence_index)
);

-- Create run_splits table
CREATE TABLE IF NOT EXISTS public.run_splits (
  id BIGSERIAL PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES public.runs(id) ON DELETE CASCADE,
  split_index INTEGER NOT NULL,
  distance_meters NUMERIC NOT NULL,
  duration_sec INTEGER NOT NULL,
  pace_sec_per_km NUMERIC NOT NULL,
  CONSTRAINT unique_run_split UNIQUE (run_id, split_index)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_runs_user_id ON public.runs(user_id);
CREATE INDEX IF NOT EXISTS idx_runs_started_at ON public.runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_run_points_run_id ON public.run_points(run_id);
CREATE INDEX IF NOT EXISTS idx_run_points_sequence ON public.run_points(run_id, sequence_index);
CREATE INDEX IF NOT EXISTS idx_run_splits_run_id ON public.run_splits(run_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_runs_updated_at BEFORE UPDATE ON public.runs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row-Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.run_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.run_splits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view their own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for runs table
CREATE POLICY "Users can view their own runs"
  ON public.runs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own runs"
  ON public.runs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own runs"
  ON public.runs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own runs"
  ON public.runs FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for run_points table
CREATE POLICY "Users can view their own run points"
  ON public.run_points FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.runs
      WHERE runs.id = run_points.run_id
      AND runs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own run points"
  ON public.run_points FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.runs
      WHERE runs.id = run_points.run_id
      AND runs.user_id = auth.uid()
    )
  );

-- RLS Policies for run_splits table
CREATE POLICY "Users can view their own run splits"
  ON public.run_splits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.runs
      WHERE runs.id = run_splits.run_id
      AND runs.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own run splits"
  ON public.run_splits FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.runs
      WHERE runs.id = run_splits.run_id
      AND runs.user_id = auth.uid()
    )
  );

