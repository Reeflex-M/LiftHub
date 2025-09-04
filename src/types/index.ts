// Types pour l'application Workout Tracker

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type Gender = 'male' | 'female' | 'other';
export type ExerciseType = 'strength' | 'cardio' | 'flexibility';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  date_of_birth: Date;
  gender: Gender;
  height: number; // en cm
  weight: number; // en kg
  experience_level: ExperienceLevel;
  goals?: string;
  profile_picture?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  instructions: string;
  muscle_groups: string[];
  equipment: string[];
  exercise_type: ExerciseType;
  image_url?: string;
  video_url?: string;
  is_custom: boolean;
  created_by?: string;
  created_at: Date;
}

export interface Program {
  id: string;
  user_id: string;
  name: string;
  description: string;
  duration_weeks: number;
  difficulty_level: DifficultyLevel;
  is_template: boolean;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  workouts?: Workout[];
}

export interface Workout {
  id: string;
  program_id: string;
  user_id: string;
  name: string;
  description?: string;
  target_muscle_groups: string[];
  estimated_duration: number; // en minutes
  day_of_week?: number;
  week_number?: number;
  created_at: Date;
  exercises?: WorkoutExercise[];
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  exercise?: Exercise;
  order_index: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_weight?: number;
  rest_time_seconds: number;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  workout_id: string;
  workout?: Workout;
  started_at: Date;
  completed_at?: Date;
  duration_minutes?: number;
  notes?: string;
  rating?: number;
  sets?: ExerciseSet[];
}

export interface ExerciseSet {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise?: Exercise;
  set_number: number;
  reps_completed: number;
  weight_used: number;
  rpe?: number; // Rating of Perceived Exertion (1-10)
  completed: boolean;
  notes?: string;
}

export interface UserStats {
  id: string;
  user_id: string;
  date: Date;
  weight?: number;
  body_fat_percentage?: number;
  notes?: string;
}

// Types pour la navigation
export type RootStackParamList = {
  Main: undefined;
  Login: undefined;
  SignUp: undefined;
  Profile: undefined;
  ExerciseDetails: { exerciseId: string };
  WorkoutSession: { workoutId: string };
  ProgramDetails: { programId: string };
  EditProgram: { programId: string };
  CreateProgram: undefined;
  CreateExercise: undefined;
  CreateWorkout: { programId?: string };
  EditWorkout: { workoutId: string };
  Statistics: undefined;
  History: undefined;
  SessionDetails: { sessionId: string };
  ExerciseProgress: undefined;
  Programs: undefined;
};

export type BottomTabParamList = {
  Dashboard: undefined;
  Workouts: undefined;
  Programs: undefined;
  History: undefined;
  Profile: undefined;
};
