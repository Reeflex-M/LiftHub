import { supabase } from './supabase';
import { Program, Workout, WorkoutExercise } from '../types';

export const programService = {
  // Récupérer tous les programmes de l'utilisateur
  async getUserPrograms(userId: string): Promise<Program[]> {
    const { data, error } = await supabase
      .from('programs')
      .select(`
        *,
        workouts(
          id,
          name,
          description,
          target_muscle_groups,
          estimated_duration,
          day_of_week,
          week_number
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Récupérer un programme par ID avec ses workouts
  async getProgramById(programId: string): Promise<Program | null> {
    const { data, error } = await supabase
      .from('programs')
      .select(`
        *,
        workouts(
          *,
          workout_exercises(
            *,
            exercise:exercises(*)
          )
        )
      `)
      .eq('id', programId)
      .single();

    if (error) throw error;
    return data;
  },

  // Créer un nouveau programme
  async createProgram(program: Partial<Program>): Promise<Program> {
    const { data, error } = await supabase
      .from('programs')
      .insert({
        ...program,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre à jour un programme
  async updateProgram(programId: string, updates: Partial<Program>): Promise<Program> {
    const { data, error } = await supabase
      .from('programs')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', programId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Supprimer un programme
  async deleteProgram(programId: string): Promise<void> {
    const { error } = await supabase
      .from('programs')
      .delete()
      .eq('id', programId);

    if (error) throw error;
  },

  // Activer/Désactiver un programme
  async toggleProgramActive(programId: string, userId: string, isActive: boolean): Promise<void> {
    // Si on active ce programme, désactiver les autres
    if (isActive) {
      await supabase
        .from('programs')
        .update({ is_active: false })
        .eq('user_id', userId)
        .neq('id', programId);
    }

    const { error } = await supabase
      .from('programs')
      .update({ is_active: isActive })
      .eq('id', programId);

    if (error) throw error;
  },

  // Dupliquer un programme
  async duplicateProgram(programId: string, newName: string): Promise<Program> {
    // Récupérer le programme original avec ses workouts
    const originalProgram = await this.getProgramById(programId);
    if (!originalProgram) throw new Error('Programme non trouvé');

    // Créer le nouveau programme
    const newProgram = await this.createProgram({
      ...originalProgram,
      id: undefined,
      name: newName,
      is_active: false,
      is_template: false,
    });

    // Copier les workouts
    if (originalProgram.workouts) {
      for (const workout of originalProgram.workouts) {
        const newWorkout = await workoutService.createWorkout({
          ...workout,
          id: undefined,
          program_id: newProgram.id,
        });

        // Copier les exercices du workout
        if (workout.exercises) {
          for (const exercise of workout.exercises) {
            await workoutService.addExerciseToWorkout(
              newWorkout.id,
              exercise.exercise_id,
              {
                order_index: exercise.order_index,
                target_sets: exercise.target_sets,
                target_reps_min: exercise.target_reps_min,
                target_reps_max: exercise.target_reps_max,
                target_weight: exercise.target_weight,
                rest_time_seconds: exercise.rest_time_seconds,
                notes: exercise.notes,
              }
            );
          }
        }
      }
    }

    return newProgram;
  },

  // Récupérer les templates de programmes
  async getProgramTemplates(): Promise<Program[]> {
    const { data, error } = await supabase
      .from('programs')
      .select(`
        *,
        workouts(
          id,
          name,
          description,
          target_muscle_groups,
          estimated_duration
        )
      `)
      .eq('is_template', true)
      .order('name');

    if (error) throw error;
    return data || [];
  },
};

// Service pour gérer les workouts
export const workoutService = {
  // Récupérer les workouts d'un programme
  async getProgramWorkouts(programId: string): Promise<Workout[]> {
    const { data, error } = await supabase
      .from('workouts')
      .select(`
        *,
        workout_exercises(
          *,
          exercise:exercises(*)
        )
      `)
      .eq('program_id', programId)
      .order('week_number')
      .order('day_of_week');

    if (error) throw error;
    return data || [];
  },

  // Créer un workout
  async createWorkout(workout: Partial<Workout>): Promise<Workout> {
    const { data, error } = await supabase
      .from('workouts')
      .insert({
        ...workout,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre à jour un workout
  async updateWorkout(workoutId: string, updates: Partial<Workout>): Promise<Workout> {
    const { data, error } = await supabase
      .from('workouts')
      .update(updates)
      .eq('id', workoutId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Supprimer un workout
  async deleteWorkout(workoutId: string): Promise<void> {
    const { error } = await supabase
      .from('workouts')
      .delete()
      .eq('id', workoutId);

    if (error) throw error;
  },

  // Ajouter un exercice à un workout
  async addExerciseToWorkout(
    workoutId: string,
    exerciseId: string,
    details: Partial<WorkoutExercise>
  ): Promise<WorkoutExercise> {
    // Récupérer l'ordre maximum actuel
    const { data: existingExercises } = await supabase
      .from('workout_exercises')
      .select('order_index')
      .eq('workout_id', workoutId)
      .order('order_index', { ascending: false })
      .limit(1);

    const maxOrder = existingExercises?.[0]?.order_index || 0;

    const { data, error } = await supabase
      .from('workout_exercises')
      .insert({
        workout_id: workoutId,
        exercise_id: exerciseId,
        order_index: maxOrder + 1,
        ...details,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Retirer un exercice d'un workout
  async removeExerciseFromWorkout(workoutExerciseId: string): Promise<void> {
    const { error } = await supabase
      .from('workout_exercises')
      .delete()
      .eq('id', workoutExerciseId);

    if (error) throw error;
  },

  // Réordonner les exercices d'un workout
  async reorderWorkoutExercises(
    workoutId: string,
    exerciseOrder: { id: string; order_index: number }[]
  ): Promise<void> {
    const updates = exerciseOrder.map(({ id, order_index }) =>
      supabase
        .from('workout_exercises')
        .update({ order_index })
        .eq('id', id)
    );

    const results = await Promise.all(updates);
    const errors = results.filter(r => r.error);
    if (errors.length > 0) {
      throw errors[0].error;
    }
  },

  // Mettre à jour les détails d'un exercice dans un workout
  async updateWorkoutExercise(
    workoutExerciseId: string,
    updates: Partial<WorkoutExercise>
  ): Promise<WorkoutExercise> {
    const { data, error } = await supabase
      .from('workout_exercises')
      .update(updates)
      .eq('id', workoutExerciseId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};
