-- Création des types ENUM
CREATE TYPE experience_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE gender_type AS ENUM ('male', 'female', 'other');
CREATE TYPE exercise_type AS ENUM ('strength', 'cardio', 'flexibility');
CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard', 'expert');

-- Table users
CREATE TABLE users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth DATE,
    gender gender_type,
    height INTEGER,
    weight DECIMAL(5,2),
    experience_level experience_level DEFAULT 'beginner',
    goals TEXT,
    profile_picture TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Table exercises
CREATE TABLE exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    instructions TEXT,
    muscle_groups TEXT[] DEFAULT '{}',
    equipment TEXT[] DEFAULT '{}',
    exercise_type exercise_type NOT NULL,
    image_url TEXT,
    video_url TEXT,
    is_custom BOOLEAN DEFAULT false,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Table programs
CREATE TABLE programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    duration_weeks INTEGER,
    difficulty_level difficulty_level,
    is_template BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Table workouts
CREATE TABLE workouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    target_muscle_groups TEXT[] DEFAULT '{}',
    estimated_duration INTEGER,
    day_of_week INTEGER CHECK (day_of_week >= 1 AND day_of_week <= 7),
    week_number INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Table workout_exercises
CREATE TABLE workout_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    order_index INTEGER NOT NULL,
    target_sets INTEGER NOT NULL,
    target_reps_min INTEGER NOT NULL,
    target_reps_max INTEGER NOT NULL,
    target_weight DECIMAL(6,2),
    rest_time_seconds INTEGER DEFAULT 60,
    notes TEXT
);

-- Table workout_sessions
CREATE TABLE workout_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER,
    notes TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5)
);

-- Table exercise_sets
CREATE TABLE exercise_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    set_number INTEGER NOT NULL,
    reps_completed INTEGER NOT NULL,
    weight_used DECIMAL(6,2) NOT NULL,
    rpe INTEGER CHECK (rpe >= 1 AND rpe <= 10),
    completed BOOLEAN DEFAULT false,
    notes TEXT
);

-- Table user_stats
CREATE TABLE user_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    weight DECIMAL(5,2),
    body_fat_percentage DECIMAL(4,2),
    notes TEXT,
    UNIQUE(user_id, date)
);

-- Indexes
CREATE INDEX idx_exercises_muscle_groups ON exercises USING GIN(muscle_groups);
CREATE INDEX idx_exercises_equipment ON exercises USING GIN(equipment);
CREATE INDEX idx_programs_user_id ON programs(user_id);
CREATE INDEX idx_workouts_program_id ON workouts(program_id);
CREATE INDEX idx_workout_exercises_workout_id ON workout_exercises(workout_id);
CREATE INDEX idx_workout_sessions_user_id ON workout_sessions(user_id);
CREATE INDEX idx_exercise_sets_session_id ON exercise_sets(session_id);
CREATE INDEX idx_user_stats_user_id ON user_stats(user_id);

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON programs
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour users
CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Politiques RLS pour exercises
CREATE POLICY "Anyone can view public exercises" ON exercises
    FOR SELECT USING (is_custom = false OR created_by = auth.uid());

CREATE POLICY "Users can insert their own exercises" ON exercises
    FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own exercises" ON exercises
    FOR UPDATE USING (created_by = auth.uid());

CREATE POLICY "Users can delete their own exercises" ON exercises
    FOR DELETE USING (created_by = auth.uid());

-- Politiques RLS pour programs
CREATE POLICY "Users can view their own programs" ON programs
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own programs" ON programs
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own programs" ON programs
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own programs" ON programs
    FOR DELETE USING (user_id = auth.uid());

-- Politiques RLS pour workouts
CREATE POLICY "Users can view their own workouts" ON workouts
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own workouts" ON workouts
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own workouts" ON workouts
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own workouts" ON workouts
    FOR DELETE USING (user_id = auth.uid());

-- Politiques RLS pour workout_exercises
CREATE POLICY "Users can view their workout exercises" ON workout_exercises
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM workouts
            WHERE workouts.id = workout_exercises.workout_id
            AND workouts.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage their workout exercises" ON workout_exercises
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM workouts
            WHERE workouts.id = workout_exercises.workout_id
            AND workouts.user_id = auth.uid()
        )
    );

-- Politiques RLS pour workout_sessions
CREATE POLICY "Users can view their own sessions" ON workout_sessions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own sessions" ON workout_sessions
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own sessions" ON workout_sessions
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own sessions" ON workout_sessions
    FOR DELETE USING (user_id = auth.uid());

-- Politiques RLS pour exercise_sets
CREATE POLICY "Users can manage their exercise sets" ON exercise_sets
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM workout_sessions
            WHERE workout_sessions.id = exercise_sets.session_id
            AND workout_sessions.user_id = auth.uid()
        )
    );

-- Politiques RLS pour user_stats
CREATE POLICY "Users can view their own stats" ON user_stats
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own stats" ON user_stats
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own stats" ON user_stats
    FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own stats" ON user_stats
    FOR DELETE USING (user_id = auth.uid());
