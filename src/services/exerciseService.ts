import { supabase } from './supabase';
import { Exercise } from '../types';

export const exerciseService = {
  // Récupérer tous les exercices (publics + personnalisés de l'utilisateur)
  async getAllExercises(userId?: string): Promise<Exercise[]> {
    let query = supabase
      .from('exercises')
      .select('*')
      .order('name');

    if (userId) {
      query = query.or(`is_custom.eq.false,created_by.eq.${userId}`);
    } else {
      query = query.eq('is_custom', false);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  // Récupérer les exercices par groupe musculaire
  async getExercisesByMuscleGroup(muscleGroup: string, userId?: string): Promise<Exercise[]> {
    let query = supabase
      .from('exercises')
      .select('*')
      .contains('muscle_groups', [muscleGroup])
      .order('name');

    if (userId) {
      query = query.or(`is_custom.eq.false,created_by.eq.${userId}`);
    } else {
      query = query.eq('is_custom', false);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  // Récupérer un exercice par ID
  async getExerciseById(id: string): Promise<Exercise | null> {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  // Créer un exercice personnalisé
  async createCustomExercise(exercise: Partial<Exercise>, userId: string): Promise<Exercise> {
    const { data, error } = await supabase
      .from('exercises')
      .insert({
        ...exercise,
        is_custom: true,
        created_by: userId,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre à jour un exercice personnalisé
  async updateCustomExercise(id: string, updates: Partial<Exercise>): Promise<Exercise> {
    const { data, error } = await supabase
      .from('exercises')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Supprimer un exercice personnalisé
  async deleteCustomExercise(id: string): Promise<void> {
    const { error } = await supabase
      .from('exercises')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Rechercher des exercices
  async searchExercises(searchTerm: string, userId?: string): Promise<Exercise[]> {
    let query = supabase
      .from('exercises')
      .select('*')
      .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
      .order('name');

    if (userId) {
      // Cette requête est plus complexe, on doit la construire différemment
      const { data, error } = await supabase
        .rpc('search_exercises', {
          search_term: searchTerm,
          user_id: userId
        });

      if (error) throw error;
      return data || [];
    } else {
      query = query.eq('is_custom', false);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  // Récupérer les groupes musculaires disponibles
  async getMuscleGroups(): Promise<string[]> {
    const { data, error } = await supabase
      .from('exercises')
      .select('muscle_groups')
      .eq('is_custom', false);

    if (error) throw error;

    // Extraire tous les groupes musculaires uniques
    const allGroups = new Set<string>();
    data?.forEach(exercise => {
      exercise.muscle_groups?.forEach((group: string) => allGroups.add(group));
    });

    return Array.from(allGroups).sort();
  },

  // Récupérer les équipements disponibles
  async getEquipmentList(): Promise<string[]> {
    const { data, error } = await supabase
      .from('exercises')
      .select('equipment')
      .eq('is_custom', false);

    if (error) throw error;

    // Extraire tous les équipements uniques
    const allEquipment = new Set<string>();
    data?.forEach(exercise => {
      exercise.equipment?.forEach((eq: string) => allEquipment.add(eq));
    });

    return Array.from(allEquipment).sort();
  },
};
