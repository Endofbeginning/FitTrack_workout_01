-- Add birthdate and gender fields to users table
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS gender TEXT;

