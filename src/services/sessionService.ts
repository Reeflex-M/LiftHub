import { supabase } from './supabase';
import { WorkoutSession, ExerciseSet, UserStats } from '../types';

export const sessionService = {
  // Démarrer une nouvelle session d'entraînement
  async startSession(workoutId: string, userId: string): Promise<WorkoutSession> {
    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({
        workout_id: workoutId,
        user_id: userId,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Terminer une session d'entraînement
  async completeSession(
    sessionId: string,
    rating?: number,
    notes?: string
  ): Promise<WorkoutSession> {
    const startTime = await this.getSessionStartTime(sessionId);
    const duration = Math.round(
      (new Date().getTime() - new Date(startTime).getTime()) / 60000
    ); // en minutes

    const { data, error } = await supabase
      .from('workout_sessions')
      .update({
        completed_at: new Date().toISOString(),
        duration_minutes: duration,
        rating,
        notes,
      })
      .eq('id', sessionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer l'heure de début d'une session
  async getSessionStartTime(sessionId: string): Promise<string> {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select('started_at')
      .eq('id', sessionId)
      .single();

    if (error) throw error;
    return data.started_at;
  },

  // Récupérer une session avec tous ses détails
  async getSession(sessionId: string): Promise<WorkoutSession | null> {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select(`
        *,
        workout:workouts(
          *,
          workout_exercises(
            *,
            exercise:exercises(*)
          )
        ),
        exercise_sets(
          *,
          exercise:exercises(*)
        )
      `)
      .eq('id', sessionId)
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer l'historique des sessions d'un utilisateur
  async getUserSessions(
    userId: string,
    limit?: number
  ): Promise<WorkoutSession[]> {
    let query = supabase
      .from('workout_sessions')
      .select(`
        *,
        workout:workouts(
          name,
          target_muscle_groups
        )
      `)
      .eq('user_id', userId)
      .order('started_at', { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  // Ajouter/Mettre à jour une série d'exercice
  async saveExerciseSet(set: Partial<ExerciseSet>): Promise<ExerciseSet> {
    if (set.id) {
      // Mise à jour
      const { data, error } = await supabase
        .from('exercise_sets')
        .update({
          reps_completed: set.reps_completed,
          weight_used: set.weight_used,
          rpe: set.rpe,
          completed: set.completed,
          notes: set.notes,
        })
        .eq('id', set.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Création
      const { data, error } = await supabase
        .from('exercise_sets')
        .insert(set)
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  },

  // Récupérer les séries d'une session pour un exercice
  async getExerciseSets(
    sessionId: string,
    exerciseId: string
  ): Promise<ExerciseSet[]> {
    const { data, error } = await supabase
      .from('exercise_sets')
      .select('*')
      .eq('session_id', sessionId)
      .eq('exercise_id', exerciseId)
      .order('set_number');

    if (error) throw error;
    return data || [];
  },

  // Supprimer une série
  async deleteSet(setId: string): Promise<void> {
    const { error } = await supabase
      .from('exercise_sets')
      .delete()
      .eq('id', setId);

    if (error) throw error;
  },

  // Récupérer les dernières performances pour un exercice
  async getLastPerformance(
    userId: string,
    exerciseId: string,
    limit: number = 1
  ): Promise<ExerciseSet[]> {
    // D'abord récupérer les sessions de l'utilisateur
    const { data: sessions, error: sessionsError } = await supabase
      .from('workout_sessions')
      .select('id')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });
    
    if (sessionsError) throw sessionsError;
    if (!sessions || sessions.length === 0) return [];
    
    const sessionIds = sessions.map(s => s.id);
    
    // Ensuite récupérer les sets pour cet exercice dans ces sessions
    const { data, error } = await supabase
      .from('exercise_sets')
      .select('*')
      .eq('exercise_id', exerciseId)
      .in('session_id', sessionIds)
      .eq('completed', true)
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  // Statistiques d'entraînement
  async getWorkoutStats(userId: string, period?: { from: Date; to: Date }) {
    let query = supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId);

    if (period) {
      query = query
        .gte('started_at', period.from.toISOString())
        .lte('started_at', period.to.toISOString());
    }

    const { data: sessions, error } = await query;

    if (error) throw error;

    const stats = {
      totalSessions: sessions?.length || 0,
      totalDuration: sessions?.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) || 0,
      averageDuration: 0,
      averageRating: 0,
    };

    if (stats.totalSessions > 0) {
      stats.averageDuration = stats.totalDuration / stats.totalSessions;
      const ratedSessions = sessions?.filter(s => s.rating !== null) || [];
      if (ratedSessions.length > 0) {
        stats.averageRating =
          ratedSessions.reduce((sum, s) => sum + (s.rating || 0), 0) /
          ratedSessions.length;
      }
    }

    return stats;
  },

  // Progression sur un exercice
  async getExerciseProgression(
    userId: string,
    exerciseId: string,
    limit: number = 10
  ) {
    const { data, error } = await supabase
      .rpc('get_exercise_progression', {
        p_user_id: userId,
        p_exercise_id: exerciseId,
        p_limit: limit,
      });

    if (error) throw error;
    return data || [];
  },
};

// Service pour gérer les statistiques utilisateur
export const statsService = {
  // Enregistrer le poids
  async recordWeight(userId: string, weight: number, notes?: string): Promise<UserStats> {
    const date = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD

    const { data, error } = await supabase
      .from('user_stats')
      .upsert({
        user_id: userId,
        date,
        weight,
        notes,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer l'historique de poids
  async getWeightHistory(
    userId: string,
    limit?: number
  ): Promise<UserStats[]> {
    let query = supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  // Récupérer les statistiques d'une période
  async getStatsForPeriod(
    userId: string,
    from: Date,
    to: Date
  ): Promise<UserStats[]> {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .gte('date', from.toISOString().split('T')[0])
      .lte('date', to.toISOString().split('T')[0])
      .order('date');

    if (error) throw error;
    return data || [];
  },
};
