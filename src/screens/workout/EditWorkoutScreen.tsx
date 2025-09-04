import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';
import { workoutService } from '../../services/programService';
import { RootStackParamList, Workout, WorkoutExercise, Exercise } from '../../types';

type EditWorkoutRouteProp = RouteProp<RootStackParamList, 'EditWorkout'>;
type EditWorkoutNavigationProp = NativeStackNavigationProp<RootStackParamList, 'EditWorkout'>;

interface EditableExercise extends WorkoutExercise {
  isDeleted?: boolean;
}

export default function EditWorkoutScreen() {
  const route = useRoute<EditWorkoutRouteProp>();
  const navigation = useNavigation<EditWorkoutNavigationProp>();
  const { user } = useAuth();
  
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutName, setWorkoutName] = useState('');
  const [workoutDescription, setWorkoutDescription] = useState('');
  const [exercises, setExercises] = useState<EditableExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);

  useEffect(() => {
    loadWorkout();
    loadAvailableExercises();
  }, []);

  const loadWorkout = async () => {
    if (!user || !route.params?.workoutId) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('workouts')
        .select(`
          *,
          workout_exercises(
            *,
            exercise:exercises(*)
          )
        `)
        .eq('id', route.params.workoutId)
        .single();

      if (error) throw error;
      
      setWorkout(data);
      setWorkoutName(data.name);
      setWorkoutDescription(data.description || '');
      setExercises(data.workout_exercises || []);
    } catch (error: any) {
      console.error('Error loading workout:', error);
      Alert.alert('Erreur', 'Impossible de charger la séance');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableExercises = async () => {
    try {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setAvailableExercises(data || []);
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const handleSave = async () => {
    if (!workout || !workoutName.trim()) {
      Alert.alert('Erreur', 'Le nom de la séance est requis');
      return;
    }

    setSaving(true);

    try {
      // Mettre à jour les informations de base de la séance
      const { error: workoutError } = await supabase
        .from('workouts')
        .update({
          name: workoutName,
          description: workoutDescription,
        })
        .eq('id', workout.id);

      if (workoutError) throw workoutError;

      // Gérer les exercices
      const activeExercises = exercises.filter(ex => !ex.isDeleted);
      
      // Supprimer les exercices marqués comme supprimés
      const deletedExercises = exercises.filter(ex => ex.isDeleted && !ex.id.startsWith('temp-'));
      for (const ex of deletedExercises) {
        await supabase
          .from('workout_exercises')
          .delete()
          .eq('id', ex.id);
      }

      // Mettre à jour ou créer les exercices actifs
      for (let i = 0; i < activeExercises.length; i++) {
        const ex = activeExercises[i];
        
        if (ex.id.startsWith('temp-')) {
          // Nouveau exercice à créer
          await supabase
            .from('workout_exercises')
            .insert({
              workout_id: workout.id,
              exercise_id: ex.exercise_id,
              order_index: i + 1,
              target_sets: ex.target_sets,
              target_reps_min: ex.target_reps_min,
              target_reps_max: ex.target_reps_max,
              target_weight: ex.target_weight,
              rest_time_seconds: ex.rest_time_seconds,
              notes: ex.notes,
            });
        } else {
          // Exercice existant à mettre à jour
          await supabase
            .from('workout_exercises')
            .update({
              order_index: i + 1,
              target_sets: ex.target_sets,
              target_reps_min: ex.target_reps_min,
              target_reps_max: ex.target_reps_max,
              target_weight: ex.target_weight,
              rest_time_seconds: ex.rest_time_seconds,
              notes: ex.notes,
            })
            .eq('id', ex.id);
        }
      }

      Alert.alert('Succès', 'Séance mise à jour avec succès');
      navigation.goBack();
    } catch (error: any) {
      console.error('Error saving workout:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications');
    } finally {
      setSaving(false);
    }
  };

  const handleAddExercise = (exercise: Exercise) => {
    const newExercise: EditableExercise = {
      id: `temp-${Date.now()}`,
      workout_id: workout?.id || '',
      exercise_id: exercise.id,
      order_index: exercises.length + 1,
      target_sets: 3,
      target_reps_min: 8,
      target_reps_max: 12,
      target_weight: null,
      rest_time_seconds: 90,
      notes: null,
      exercise: exercise,
    };

    setExercises([...exercises, newExercise]);
    setShowAddExerciseModal(false);
    setSearchQuery('');
  };

  const handleRemoveExercise = (exerciseId: string) => {
    Alert.alert(
      'Supprimer l\'exercice',
      'Êtes-vous sûr de vouloir supprimer cet exercice de la séance ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            setExercises(exercises.map(ex =>
              ex.id === exerciseId ? { ...ex, isDeleted: true } : ex
            ));
          },
        },
      ]
    );
  };

  const updateExerciseData = (exerciseId: string, field: keyof EditableExercise, value: any) => {
    setExercises(exercises.map(ex =>
      ex.id === exerciseId ? { ...ex, [field]: value } : ex
    ));
  };

  const filteredExercises = availableExercises.filter(exercise =>
    exercise.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exercise.muscle_group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const moveExerciseUp = (index: number) => {
    if (index > 0) {
      const newExercises = [...exercises];
      [newExercises[index - 1], newExercises[index]] = [newExercises[index], newExercises[index - 1]];
      setExercises(newExercises);
    }
  };

  const moveExerciseDown = (index: number) => {
    if (index < exercises.length - 1) {
      const newExercises = [...exercises];
      [newExercises[index], newExercises[index + 1]] = [newExercises[index + 1], newExercises[index]];
      setExercises(newExercises);
    }
  };

  const renderExercise = ({ item, index }: { item: EditableExercise; index: number }) => {
    if (item.isDeleted) return null;

    const isEditing = editingExerciseId === item.id;

    const activeExercises = exercises.filter(ex => !ex.isDeleted);
    const actualIndex = activeExercises.findIndex(ex => ex.id === item.id);
    const canMoveUp = actualIndex > 0;
    const canMoveDown = actualIndex < activeExercises.length - 1;

    return (
      <TouchableOpacity
        style={styles.exerciseCard}
        onPress={() => setEditingExerciseId(isEditing ? null : item.id)}
        activeOpacity={0.8}
      >
        <View style={styles.exerciseHeader}>
          <View style={styles.exerciseInfo}>
            <Text style={styles.exerciseName}>{item.exercise?.name}</Text>
            <Text style={styles.exerciseMuscle}>
              {item.exercise?.muscle_group?.replace('_', ' ') || 'Non spécifié'}
            </Text>
          </View>
          <View style={styles.exerciseActions}>
            <TouchableOpacity onPress={() => handleRemoveExercise(item.id)}>
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
            <View style={styles.moveButtons}>
              <TouchableOpacity 
                onPress={() => moveExerciseUp(actualIndex)}
                disabled={!canMoveUp}
                style={styles.moveButton}
              >
                <Ionicons name="chevron-up" size={20} color={canMoveUp ? "#666" : "#ddd"} />
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => moveExerciseDown(actualIndex)}
                disabled={!canMoveDown}
                style={styles.moveButton}
              >
                <Ionicons name="chevron-down" size={20} color={canMoveDown ? "#666" : "#ddd"} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {isEditing && (
          <View style={styles.exerciseDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Séries</Text>
              <TextInput
                style={styles.detailInput}
                value={item.target_sets.toString()}
                onChangeText={(value) => updateExerciseData(item.id, 'target_sets', parseInt(value) || 0)}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Répétitions</Text>
              <View style={styles.repsContainer}>
                <TextInput
                  style={[styles.detailInput, styles.repsInput]}
                  value={item.target_reps_min.toString()}
                  onChangeText={(value) => updateExerciseData(item.id, 'target_reps_min', parseInt(value) || 0)}
                  keyboardType="numeric"
                />
                <Text style={styles.repsSeparator}>-</Text>
                <TextInput
                  style={[styles.detailInput, styles.repsInput]}
                  value={item.target_reps_max.toString()}
                  onChangeText={(value) => updateExerciseData(item.id, 'target_reps_max', parseInt(value) || 0)}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Poids cible (kg)</Text>
              <TextInput
                style={styles.detailInput}
                value={item.target_weight?.toString() || ''}
                onChangeText={(value) => updateExerciseData(item.id, 'target_weight', value ? parseFloat(value) : null)}
                keyboardType="numeric"
                placeholder="Optionnel"
              />
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Repos (secondes)</Text>
              <TextInput
                style={styles.detailInput}
                value={item.rest_time_seconds.toString()}
                onChangeText={(value) => updateExerciseData(item.id, 'rest_time_seconds', parseInt(value) || 0)}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.notesRow}>
              <Text style={styles.detailLabel}>Notes</Text>
              <TextInput
                style={styles.notesInput}
                value={item.notes || ''}
                onChangeText={(value) => updateExerciseData(item.id, 'notes', value)}
                placeholder="Notes optionnelles..."
                multiline
              />
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Modifier la séance</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.saveButton}>Enregistrer</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.formSection}>
          <Text style={styles.label}>Nom de la séance</Text>
          <TextInput
            style={styles.input}
            value={workoutName}
            onChangeText={setWorkoutName}
            placeholder="Ex: Push Day"
          />
        </View>

        <View style={styles.formSection}>
          <Text style={styles.label}>Description (optionnel)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={workoutDescription}
            onChangeText={setWorkoutDescription}
            placeholder="Notes sur cette séance..."
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.exercisesSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Exercices</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowAddExerciseModal(true)}
            >
              <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
              <Text style={styles.addButtonText}>Ajouter</Text>
            </TouchableOpacity>
          </View>

          <View>
            {exercises.filter(ex => !ex.isDeleted).map((exercise, index) => (
              <View key={exercise.id}>
                {renderExercise({ item: exercise, index })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Add Exercise Modal */}
      <Modal
        visible={showAddExerciseModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ajouter un exercice</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowAddExerciseModal(false);
                  setSearchQuery('');
                }}
              >
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un exercice..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <ScrollView style={styles.exercisesList}>
              {filteredExercises.map((exercise) => {
                const isAlreadyInWorkout = exercises.some(
                  ex => ex.exercise_id === exercise.id && !ex.isDeleted
                );
                
                return (
                  <TouchableOpacity
                    key={exercise.id}
                    style={[styles.exerciseItem, isAlreadyInWorkout && styles.exerciseItemDisabled]}
                    onPress={() => !isAlreadyInWorkout && handleAddExercise(exercise)}
                    disabled={isAlreadyInWorkout}
                  >
                    <View style={styles.exerciseItemContent}>
                      <Text style={[styles.exerciseItemName, isAlreadyInWorkout && styles.exerciseItemNameDisabled]}>
                        {exercise.name}
                      </Text>
                      <Text style={styles.exerciseItemMuscle}>
                        {exercise.muscle_group?.replace('_', ' ') || 'Non spécifié'}
                      </Text>
                    </View>
                    {isAlreadyInWorkout && (
                      <Text style={styles.alreadyAddedText}>Déjà dans la séance</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  saveButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  content: {
    flex: 1,
  },
  formSection: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  exercisesSection: {
    backgroundColor: '#fff',
    padding: 20,
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 5,
  },
  exerciseCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  exerciseCardActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  exerciseMuscle: {
    fontSize: 14,
    color: '#666',
    textTransform: 'capitalize',
  },
  exerciseActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseDetails: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  detailInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    width: 80,
    textAlign: 'center',
  },
  repsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  repsInput: {
    width: 50,
  },
  repsSeparator: {
    marginHorizontal: 8,
    fontSize: 16,
    color: '#666',
  },
  notesRow: {
    marginTop: 8,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginTop: 6,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  exercisesList: {
    maxHeight: 400,
  },
  exerciseItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseItemDisabled: {
    opacity: 0.5,
  },
  exerciseItemContent: {
    flex: 1,
  },
  exerciseItemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  exerciseItemNameDisabled: {
    color: '#999',
  },
  exerciseItemMuscle: {
    fontSize: 14,
    color: '#666',
    textTransform: 'capitalize',
  },
  alreadyAddedText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  moveButtons: {
    flexDirection: 'column',
    marginLeft: 10,
  },
  moveButton: {
    padding: 4,
  },
});
