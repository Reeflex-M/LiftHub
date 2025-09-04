import React, { useState, useEffect, useRef } from 'react';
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
import { programService, workoutService } from '../../services/programService';
import { sessionService } from '../../services/sessionService';
import { RootStackParamList, Workout, WorkoutExercise, ExerciseSet, WorkoutSession } from '../../types';

type WorkoutSessionRouteProp = RouteProp<RootStackParamList, 'WorkoutSession'>;
type WorkoutSessionNavigationProp = NativeStackNavigationProp<RootStackParamList, 'WorkoutSession'>;

interface ExerciseSetData {
  setNumber: number;
  reps: string;
  weight: string;
  completed: boolean;
  id?: string;
}

interface LastPerformanceData {
  exerciseId: string;
  sets: ExerciseSet[];
  totalSets: number;
  avgWeight: number;
  avgReps: number;
  suggestion: {
    weight: number;
    reps: number;
    message: string;
  };
}

export default function WorkoutSessionScreen() {
  const route = useRoute<WorkoutSessionRouteProp>();
  const navigation = useNavigation<WorkoutSessionNavigationProp>();
  const { user } = useAuth();
  
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [exerciseSets, setExerciseSets] = useState<{ [exerciseId: string]: ExerciseSetData[] }>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [sessionRating, setSessionRating] = useState(0);
  const [sessionNotes, setSessionNotes] = useState('');
  const [lastPerformances, setLastPerformances] = useState<{ [exerciseId: string]: LastPerformanceData }>({});
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [exercises, setExercises] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const restIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadWorkoutAndStartSession();
    loadExercises();
    
    // Timer pour le temps écoulé
    intervalRef.current = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    // Timer pour le repos
    if (restTimer !== null && restTimer > 0) {
      restIntervalRef.current = setInterval(() => {
        setRestTimer(prev => {
          if (prev && prev > 1) return prev - 1;
          return null;
        });
      }, 1000);
    } else {
      if (restIntervalRef.current) {
        clearInterval(restIntervalRef.current);
        restIntervalRef.current = null;
      }
    }

    return () => {
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
    };
  }, [restTimer]);

  const loadWorkoutAndStartSession = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Charger le workout
      const { data: workoutData } = await supabase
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

      if (!workoutData) throw new Error('Workout non trouvé');
      
      setWorkout(workoutData);

      // Démarrer une nouvelle session
      const newSession = await sessionService.startSession(route.params.workoutId, user.id);
      setSession(newSession);

      // Initialiser les séries pour chaque exercice
      const initialSets: { [exerciseId: string]: ExerciseSetData[] } = {};
      workoutData.workout_exercises?.forEach((we: WorkoutExercise) => {
        initialSets[we.exercise_id] = Array.from({ length: we.target_sets }, (_, i) => ({
          setNumber: i + 1,
          reps: we.target_reps_max.toString(),
          weight: we.target_weight?.toString() || '',
          completed: false,
        }));
      });
      setExerciseSets(initialSets);

      // Charger les dernières performances pour chaque exercice
      const performances: { [exerciseId: string]: LastPerformanceData } = {};
      
      for (const we of workoutData.workout_exercises || []) {
        try {
          const lastPerf = await sessionService.getLastPerformance(user.id, we.exercise_id, 10);
        if (lastPerf.length > 0) {
          // Analyser les dernières performances
          const lastSession = lastPerf.filter(p => p.session_id === lastPerf[0].session_id);
          const totalSets = lastSession.length;
          const avgWeight = lastSession.reduce((sum, s) => sum + s.weight_used, 0) / totalSets;
          const avgReps = lastSession.reduce((sum, s) => sum + s.reps_completed, 0) / totalSets;
          
          // Calculer les suggestions de progression
          let suggestedWeight = avgWeight;
          let suggestedReps = avgReps;
          let message = '';
          
          // Si toutes les séries ont été complétées avec succès
          if (lastSession.every(s => s.completed)) {
            // Suggérer une augmentation de poids
            suggestedWeight = Math.ceil(avgWeight / 2.5) * 2.5 + 2.5; // Arrondir au 2.5kg supérieur
            message = `Dernière fois: ${totalSets}×${Math.round(avgReps)} @ ${avgWeight}kg → Essaye ${suggestedWeight}kg`;
          } else {
            // Garder le même poids mais suggérer plus de reps
            suggestedReps = Math.round(avgReps) + 1;
            message = `Dernière fois: ${totalSets}×${Math.round(avgReps)} @ ${avgWeight}kg → Essaye ${suggestedReps} reps`;
          }
          
          performances[we.exercise_id] = {
            exerciseId: we.exercise_id,
            sets: lastSession,
            totalSets,
            avgWeight,
            avgReps,
            suggestion: {
              weight: suggestedWeight,
              reps: suggestedReps,
              message
            }
          };
          
          // Pré-remplir avec les suggestions
          initialSets[we.exercise_id] = initialSets[we.exercise_id].map(set => ({
            ...set,
            weight: suggestedWeight.toString(),
            reps: suggestedReps.toString(),
          }));
        }
        } catch (perfError) {
          console.log('Could not load last performance for exercise:', we.exercise_id);
          // Continue sans les performances précédentes
        }
      }
      
      setLastPerformances(performances);
      setExerciseSets({ ...initialSets });

    } catch (error: any) {
      console.error('Error loading workout:', error);
      Alert.alert(
        'Erreur', 
        error.message || 'Impossible de charger l\'entraînement',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const currentExercise = workout?.workout_exercises?.[currentExerciseIndex];
  const currentExerciseSets = currentExercise ? exerciseSets[currentExercise.exercise_id] || [] : [];

  const handleSetComplete = async (setIndex: number) => {
    if (!currentExercise || !session) return;

    const sets = [...currentExerciseSets];
    const set = sets[setIndex];
    
    if (!set.reps || !set.weight) {
      Alert.alert('Erreur', 'Veuillez remplir les répétitions et le poids');
      return;
    }

    try {
      setSaving(true);
      
      // Sauvegarder la série
      const savedSet = await sessionService.saveExerciseSet({
        id: set.id,
        session_id: session.id,
        exercise_id: currentExercise.exercise_id,
        set_number: set.setNumber,
        reps_completed: parseInt(set.reps),
        weight_used: parseFloat(set.weight),
        completed: true,
      });

      sets[setIndex] = { ...set, completed: true, id: savedSet.id };
      setExerciseSets({
        ...exerciseSets,
        [currentExercise.exercise_id]: sets,
      });

      // Démarrer le timer de repos si ce n'est pas la dernière série
      if (setIndex < sets.length - 1) {
        setRestTimer(currentExercise.rest_time_seconds);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder la série');
    } finally {
      setSaving(false);
    }
  };

  const handleNextExercise = () => {
    if (currentExerciseIndex < (workout?.workout_exercises?.length || 0) - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
      setRestTimer(null);
    } else {
      // Fin de l'entraînement
      setShowCompleteModal(true);
    }
  };

  const handlePreviousExercise = () => {
    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex(currentExerciseIndex - 1);
      setRestTimer(null);
    }
  };

  const handleCompleteWorkout = async () => {
    if (!session) return;

    try {
      await sessionService.completeSession(session.id, sessionRating, sessionNotes);
      navigation.navigate('Main');
      Alert.alert('Bravo !', 'Entraînement terminé avec succès !');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de terminer l\'entraînement');
    }
  };

  const updateSetData = (setIndex: number, field: 'reps' | 'weight', value: string) => {
    if (!currentExercise) return;

    const sets = [...currentExerciseSets];
    sets[setIndex] = { ...sets[setIndex], [field]: value };
    setExerciseSets({
      ...exerciseSets,
      [currentExercise.exercise_id]: sets,
    });
  };

  const handleAddSet = () => {
    if (!currentExercise) return;
    
    const sets = [...currentExerciseSets];
    const lastSet = sets[sets.length - 1];
    
    // Créer une nouvelle série avec les mêmes paramètres que la dernière
    const newSet: ExerciseSetData = {
      setNumber: sets.length + 1,
      reps: lastSet?.reps || currentExercise.target_reps_max.toString(),
      weight: lastSet?.weight || currentExercise.target_weight?.toString() || '',
      completed: false,
    };
    
    sets.push(newSet);
    setExerciseSets({
      ...exerciseSets,
      [currentExercise.exercise_id]: sets,
    });
  };
  
  const handleRemoveSet = async (setIndex: number) => {
    if (!currentExercise) return;
    
    const sets = [...currentExerciseSets];
    const setToRemove = sets[setIndex];
    
    // Si la série a un ID, elle a été sauvegardée et doit être supprimée de la DB
    if (setToRemove.id) {
      try {
        await sessionService.deleteSet(setToRemove.id);
      } catch (error) {
        Alert.alert('Erreur', 'Impossible de supprimer la série');
        return;
      }
    }
    
    // Retirer la série de la liste
    sets.splice(setIndex, 1);
    
    // Renuméroter les séries restantes
    sets.forEach((set, index) => {
      set.setNumber = index + 1;
    });
    
    setExerciseSets({
      ...exerciseSets,
      [currentExercise.exercise_id]: sets,
    });
  };

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name');
      
      if (error) throw error;
      setExercises(data || []);
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const filteredExercises = exercises.filter(exercise => 
    exercise.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exercise.muscle_group?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddExerciseToWorkout = async (exercise: any) => {
    if (!workout) return;

    try {
      // Ajouter l'exercice à la séance
      const newExercise: WorkoutExercise = {
        id: `temp-${Date.now()}`, // ID temporaire
        workout_id: workout.id,
        exercise_id: exercise.id,
        order_index: (workout.workout_exercises?.length || 0) + 1,
        target_sets: 3,
        target_reps_min: 8,
        target_reps_max: 12,
        target_weight: null,
        rest_time_seconds: 90,
        notes: null,
        exercise: exercise,
      };

      // Ajouter l'exercice au workout local
      const updatedWorkout = {
        ...workout,
        workout_exercises: [...(workout.workout_exercises || []), newExercise]
      };
      setWorkout(updatedWorkout);

      // Initialiser les séries pour le nouvel exercice
      setExerciseSets({
        ...exerciseSets,
        [exercise.id]: Array.from({ length: 3 }, (_, i) => ({
          setNumber: i + 1,
          reps: '10',
          weight: '',
          completed: false,
        }))
      });

      // Fermer le modal et aller au nouvel exercice
      setShowAddExerciseModal(false);
      setSearchQuery('');
      setCurrentExerciseIndex(updatedWorkout.workout_exercises.length - 1);

      // Sauvegarder dans la base de données
      const { error } = await supabase
        .from('workout_exercises')
        .insert({
          workout_id: workout.id,
          exercise_id: exercise.id,
          order_index: newExercise.order_index,
          target_sets: newExercise.target_sets,
          target_reps_min: newExercise.target_reps_min,
          target_reps_max: newExercise.target_reps_max,
          rest_time_seconds: newExercise.rest_time_seconds,
        });

      if (error) {
        console.error('Error saving exercise to workout:', error);
        Alert.alert('Erreur', 'Impossible d\'ajouter l\'exercice');
      }
    } catch (error) {
      console.error('Error adding exercise:', error);
      Alert.alert('Erreur', 'Impossible d\'ajouter l\'exercice');
    }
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color="#fff" />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.workoutName}>{workout?.name}</Text>
          <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
        </View>
        
        <TouchableOpacity onPress={() => setShowCompleteModal(true)}>
          <Ionicons name="checkmark" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View 
          style={[
            styles.progressBar,
            { 
              width: `${((currentExerciseIndex + 1) / (workout?.workout_exercises?.length || 1)) * 100}%` 
            }
          ]} 
        />
      </View>

      {/* Rest timer */}
      {restTimer !== null && (
        <View style={styles.restTimerContainer}>
          <Text style={styles.restTimerLabel}>Temps de repos</Text>
          <Text style={styles.restTimerValue}>{restTimer}s</Text>
          <TouchableOpacity 
            style={styles.skipRestButton}
            onPress={() => setRestTimer(null)}
          >
            <Text style={styles.skipRestText}>Passer</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView style={styles.content}>
        {/* Exercise info */}
        {currentExercise && (
          <View style={styles.exerciseContainer}>
            <View style={styles.exerciseHeader}>
              <Text style={styles.exerciseName}>
                {currentExercise.exercise?.name}
              </Text>
              <Text style={styles.exerciseNumber}>
                {currentExerciseIndex + 1} / {workout?.workout_exercises?.length}
              </Text>
            </View>

            {/* Affichage des dernières performances et suggestions */}
            {lastPerformances[currentExercise.exercise_id] && (
              <View style={styles.lastPerformanceContainer}>
                <View style={styles.lastPerformanceHeader}>
                  <Ionicons name="trending-up" size={20} color="#4CAF50" />
                  <Text style={styles.lastPerformanceTitle}>Progression suggérée</Text>
                </View>
                <Text style={styles.suggestionText}>
                  {lastPerformances[currentExercise.exercise_id].suggestion.message}
                </Text>
              </View>
            )}

            {currentExercise.exercise?.instructions && (
              <TouchableOpacity style={styles.instructionsButton}>
                <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
                <Text style={styles.instructionsButtonText}>Instructions</Text>
              </TouchableOpacity>
            )}

            {/* Target info */}
            <View style={styles.targetInfo}>
              <View style={styles.targetItem}>
                <Text style={styles.targetLabel}>Séries</Text>
                <Text style={styles.targetValue}>{currentExercise.target_sets}</Text>
              </View>
              <View style={styles.targetItem}>
                <Text style={styles.targetLabel}>Répétitions</Text>
                <Text style={styles.targetValue}>
                  {currentExercise.target_reps_min}-{currentExercise.target_reps_max}
                </Text>
              </View>
              {currentExercise.target_weight && (
                <View style={styles.targetItem}>
                  <Text style={styles.targetLabel}>Poids cible</Text>
                  <Text style={styles.targetValue}>{currentExercise.target_weight} kg</Text>
                </View>
              )}
            </View>

            {/* Sets */}
            <View style={styles.setsContainer}>
              {currentExerciseSets.map((set, index) => (
                <View key={index} style={styles.setRow}>
                  <Text style={styles.setNumber}>Série {set.setNumber}</Text>
                  
                  <View style={styles.setInputs}>
                    <TextInput
                      style={[styles.input, set.completed && styles.inputCompleted]}
                      value={set.weight}
                      onChangeText={(value) => updateSetData(index, 'weight', value)}
                      placeholder="kg"
                      keyboardType="numeric"
                      editable={!set.completed}
                    />
                    
                    <Text style={styles.inputSeparator}>×</Text>
                    
                    <TextInput
                      style={[styles.input, set.completed && styles.inputCompleted]}
                      value={set.reps}
                      onChangeText={(value) => updateSetData(index, 'reps', value)}
                      placeholder="reps"
                      keyboardType="numeric"
                      editable={!set.completed}
                    />
                  </View>
                  
                  <View style={styles.setActions}>
                    <TouchableOpacity
                      style={[styles.completeButton, set.completed && styles.completeButtonDone]}
                      onPress={() => !set.completed && handleSetComplete(index)}
                      disabled={set.completed || saving}
                    >
                      <Ionicons 
                        name={set.completed ? "checkmark-circle" : "checkmark-circle-outline"} 
                        size={32} 
                        color={set.completed ? "#4CAF50" : "#007AFF"} 
                      />
                    </TouchableOpacity>
                    
                    {/* Bouton pour supprimer une série (seulement si non complétée et qu'il y a plus d'une série) */}
                    {!set.completed && currentExerciseSets.length > 1 && (
                      <TouchableOpacity
                        style={styles.deleteSetButton}
                        onPress={() => handleRemoveSet(index)}
                      >
                        <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
              
              {/* Bouton pour ajouter une série */}
              <TouchableOpacity
                style={styles.addSetButton}
                onPress={handleAddSet}
              >
                <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
                <Text style={styles.addSetText}>Ajouter une série</Text>
              </TouchableOpacity>
            </View>

            {/* Notes */}
            {currentExercise.notes && (
              <View style={styles.notesContainer}>
                <Text style={styles.notesLabel}>Notes</Text>
                <Text style={styles.notesText}>{currentExercise.notes}</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Add exercise button */}
      <TouchableOpacity 
        style={styles.addExerciseButton}
        onPress={() => setShowAddExerciseModal(true)}
      >
        <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
        <Text style={styles.addExerciseButtonText}>Ajouter un exercice</Text>
      </TouchableOpacity>

      {/* Navigation buttons */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity
          style={[styles.navButton, currentExerciseIndex === 0 && styles.navButtonDisabled]}
          onPress={handlePreviousExercise}
          disabled={currentExerciseIndex === 0}
        >
          <Ionicons name="chevron-back" size={24} color={currentExerciseIndex === 0 ? "#ccc" : "#007AFF"} />
          <Text style={[styles.navButtonText, currentExerciseIndex === 0 && styles.navButtonTextDisabled]}>
            Précédent
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.navButton}
          onPress={handleNextExercise}
        >
          <Text style={styles.navButtonText}>
            {currentExerciseIndex === (workout?.workout_exercises?.length || 0) - 1 ? 'Terminer' : 'Suivant'}
          </Text>
          <Ionicons name="chevron-forward" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Complete workout modal */}
      <Modal
        visible={showCompleteModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Terminer l'entraînement ?</Text>
            
            <Text style={styles.modalLabel}>Comment était votre séance ?</Text>
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setSessionRating(star)}
                >
                  <Ionicons
                    name={star <= sessionRating ? "star" : "star-outline"}
                    size={32}
                    color="#FFD700"
                  />
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.modalLabel}>Notes (optionnel)</Text>
            <TextInput
              style={styles.notesInput}
              multiline
              numberOfLines={3}
              value={sessionNotes}
              onChangeText={setSessionNotes}
              placeholder="Comment vous êtes-vous senti ?"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowCompleteModal(false)}
              >
                <Text style={styles.cancelButtonText}>Continuer</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleCompleteWorkout}
              >
                <Text style={styles.confirmButtonText}>Terminer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Exercise Modal */}
      <Modal
        visible={showAddExerciseModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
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
                const isAlreadyInWorkout = workout?.workout_exercises?.some(
                  we => we.exercise_id === exercise.id
                );
                
                return (
                  <TouchableOpacity
                    key={exercise.id}
                    style={[styles.exerciseItem, isAlreadyInWorkout && styles.exerciseItemDisabled]}
                    onPress={() => !isAlreadyInWorkout && handleAddExerciseToWorkout(exercise)}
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
    backgroundColor: '#007AFF',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCenter: {
    alignItems: 'center',
  },
  workoutName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  timer: {
    fontSize: 16,
    color: '#E3F2FD',
    marginTop: 4,
  },
  progressContainer: {
    height: 4,
    backgroundColor: '#E0E0E0',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  restTimerContainer: {
    backgroundColor: '#FF9800',
    padding: 20,
    alignItems: 'center',
  },
  restTimerLabel: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 5,
  },
  restTimerValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  skipRestButton: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 20,
  },
  skipRestText: {
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  exerciseContainer: {
    padding: 20,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  exerciseNumber: {
    fontSize: 16,
    color: '#666',
  },
  instructionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  instructionsButtonText: {
    color: '#007AFF',
    marginLeft: 5,
    fontSize: 16,
  },
  targetInfo: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  targetItem: {
    flex: 1,
    alignItems: 'center',
  },
  targetLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  targetValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  setsContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  setNumber: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    width: 80,
  },
  setInputs: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 8,
    fontSize: 18,
    width: 70,
    textAlign: 'center',
  },
  inputCompleted: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
  },
  inputSeparator: {
    fontSize: 20,
    color: '#666',
    marginHorizontal: 10,
  },
  completeButton: {
    padding: 5,
  },
  completeButtonDone: {
    opacity: 0.7,
  },
  setActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  deleteSetButton: {
    padding: 5,
    opacity: 0.8,
  },
  addSetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  addSetText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  lastPerformanceContainer: {
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  lastPerformanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  lastPerformanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2E7D32',
    marginLeft: 8,
  },
  suggestionText: {
    fontSize: 16,
    color: '#1B5E20',
    fontWeight: '500',
  },
  notesContainer: {
    marginTop: 20,
    backgroundColor: '#FFF9C4',
    borderRadius: 10,
    padding: 15,
  },
  notesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F57F17',
    marginBottom: 5,
  },
  notesText: {
    fontSize: 14,
    color: '#666',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: 16,
    color: '#007AFF',
    marginHorizontal: 5,
  },
  navButtonTextDisabled: {
    color: '#ccc',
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
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
    marginTop: 15,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 25,
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    marginRight: 10,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#007AFF',
    marginLeft: 10,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  addExerciseButton: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
  },
  addExerciseButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
});
