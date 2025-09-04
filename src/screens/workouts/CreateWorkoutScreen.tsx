import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { exerciseService } from '../../services/exerciseService';
import { workoutService } from '../../services/programService';
import { Exercise, RootStackParamList, WorkoutExercise } from '../../types';

type CreateWorkoutRouteProp = RouteProp<RootStackParamList, 'CreateWorkout'>;
type CreateWorkoutNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface SelectedExercise {
  exercise: Exercise;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetWeight?: number;
  restTimeSeconds: number;
  notes?: string;
}

export default function CreateWorkoutScreen() {
  const navigation = useNavigation<CreateWorkoutNavigationProp>();
  const route = useRoute<CreateWorkoutRouteProp>();
  const { user } = useAuth();
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<SelectedExercise[]>([]);
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [editingExerciseIndex, setEditingExerciseIndex] = useState<number | null>(null);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      setLoading(true);
      const data = await exerciseService.getAllExercises(user?.id);
      setExercises(data);
    } catch (error) {
      console.error('Error loading exercises:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddExercise = (exercise: Exercise) => {
    const newExercise: SelectedExercise = {
      exercise,
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      targetWeight: undefined,
      restTimeSeconds: 90,
      notes: '',
    };
    setSelectedExercises([...selectedExercises, newExercise]);
    setShowExerciseModal(false);
    setSearchText('');
  };

  const handleRemoveExercise = (index: number) => {
    const updated = [...selectedExercises];
    updated.splice(index, 1);
    setSelectedExercises(updated);
  };

  const handleUpdateExercise = (index: number, updates: Partial<SelectedExercise>) => {
    const updated = [...selectedExercises];
    updated[index] = { ...updated[index], ...updates };
    setSelectedExercises(updated);
  };

  const handleMoveExercise = (fromIndex: number, direction: 'up' | 'down') => {
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= selectedExercises.length) return;
    
    const updated = [...selectedExercises];
    [updated[fromIndex], updated[toIndex]] = [updated[toIndex], updated[fromIndex]];
    setSelectedExercises(updated);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un nom pour la séance');
      return;
    }

    if (selectedExercises.length === 0) {
      Alert.alert('Erreur', 'Veuillez ajouter au moins un exercice');
      return;
    }

    if (!user) return;

    try {
      setSaving(true);
      
      // Créer la séance
      const workoutData = {
        name: name.trim(),
        description: description.trim(),
        user_id: user.id,
        program_id: route.params?.programId,
        target_muscle_groups: Array.from(new Set(
          selectedExercises.flatMap(se => se.exercise.muscle_groups)
        )),
        estimated_duration: selectedExercises.length * 10, // Estimation approximative
      };

      const newWorkout = await workoutService.createWorkout(workoutData);

      // Ajouter les exercices à la séance
      for (let i = 0; i < selectedExercises.length; i++) {
        const se = selectedExercises[i];
        await workoutService.addExerciseToWorkout(
          newWorkout.id,
          se.exercise.id,
          {
            order_index: i + 1,
            target_sets: se.targetSets,
            target_reps_min: se.targetRepsMin,
            target_reps_max: se.targetRepsMax,
            target_weight: se.targetWeight,
            rest_time_seconds: se.restTimeSeconds,
            notes: se.notes,
          }
        );
      }

      Alert.alert('Succès', 'Séance créée avec succès', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      console.error('Error creating workout:', error);
      Alert.alert(
        'Erreur', 
        error.message || 'Impossible de créer la séance',
        [{ text: 'OK' }]
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredExercises = exercises.filter(exercise =>
    exercise.name.toLowerCase().includes(searchText.toLowerCase()) ||
    exercise.muscle_groups.some(mg => mg.toLowerCase().includes(searchText.toLowerCase()))
  );

  const ExerciseSelectionModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showExerciseModal}
      onRequestClose={() => setShowExerciseModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Ajouter un exercice</Text>
            <TouchableOpacity onPress={() => setShowExerciseModal(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#666" />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un exercice..."
              value={searchText}
              onChangeText={setSearchText}
            />
          </View>
          
          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.exerciseItem}
                onPress={() => handleAddExercise(item)}
              >
                <View style={styles.exerciseItemContent}>
                  <Text style={styles.exerciseItemName}>{item.name}</Text>
                  <View style={styles.exerciseItemTags}>
                    {item.muscle_groups.map((mg, index) => (
                      <Text key={index} style={styles.exerciseItemTag}>
                        {mg}
                      </Text>
                    ))}
                  </View>
                </View>
                <Ionicons name="add-circle" size={24} color="#007AFF" />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>Aucun exercice trouvé</Text>
            }
          />
        </View>
      </View>
    </Modal>
  );

  const ExerciseDetailsModal = () => {
    if (editingExerciseIndex === null) return null;
    const exercise = selectedExercises[editingExerciseIndex];
    
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={editingExerciseIndex !== null}
        onRequestClose={() => setEditingExerciseIndex(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{exercise.exercise.name}</Text>
              <TouchableOpacity onPress={() => setEditingExerciseIndex(null)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.detailsForm}>
              <View style={styles.formRow}>
                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Séries</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={exercise.targetSets.toString()}
                    onChangeText={(text) => {
                      const value = parseInt(text) || 1;
                      handleUpdateExercise(editingExerciseIndex, { targetSets: value });
                    }}
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Reps (min-max)</Text>
                  <View style={styles.rangeInput}>
                    <TextInput
                      style={[styles.fieldInput, styles.rangeFieldInput]}
                      value={exercise.targetRepsMin.toString()}
                      onChangeText={(text) => {
                        const value = parseInt(text) || 1;
                        handleUpdateExercise(editingExerciseIndex, { targetRepsMin: value });
                      }}
                      keyboardType="numeric"
                    />
                    <Text style={styles.rangeSeparator}>-</Text>
                    <TextInput
                      style={[styles.fieldInput, styles.rangeFieldInput]}
                      value={exercise.targetRepsMax.toString()}
                      onChangeText={(text) => {
                        const value = parseInt(text) || 1;
                        handleUpdateExercise(editingExerciseIndex, { targetRepsMax: value });
                      }}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              </View>
              
              <View style={styles.formRow}>
                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Poids cible (kg)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={exercise.targetWeight?.toString() || ''}
                    onChangeText={(text) => {
                      const value = text ? parseFloat(text) : undefined;
                      handleUpdateExercise(editingExerciseIndex, { targetWeight: value });
                    }}
                    keyboardType="numeric"
                    placeholder="Optionnel"
                  />
                </View>
                
                <View style={styles.formField}>
                  <Text style={styles.fieldLabel}>Repos (sec)</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={exercise.restTimeSeconds.toString()}
                    onChangeText={(text) => {
                      const value = parseInt(text) || 60;
                      handleUpdateExercise(editingExerciseIndex, { restTimeSeconds: value });
                    }}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              
              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Notes</Text>
                <TextInput
                  style={[styles.fieldInput, styles.notesInput]}
                  value={exercise.notes}
                  onChangeText={(text) => {
                    handleUpdateExercise(editingExerciseIndex, { notes: text });
                  }}
                  placeholder="Instructions spécifiques, conseils..."
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>
            
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => setEditingExerciseIndex(null)}
            >
              <Text style={styles.doneButtonText}>Terminer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nouvelle séance</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.saveButton}>Créer</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nom de la séance *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Push Day, Jambes, Full Body..."
              placeholderTextColor="#999"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Description de la séance"
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.exercisesSection}>
            <Text style={styles.sectionTitle}>
              Exercices ({selectedExercises.length})
            </Text>
            
            {selectedExercises.map((exercise, index) => (
              <View key={index} style={styles.selectedExercise}>
                <View style={styles.exerciseOrder}>
                  <TouchableOpacity
                    onPress={() => handleMoveExercise(index, 'up')}
                    disabled={index === 0}
                  >
                    <Ionicons 
                      name="chevron-up" 
                      size={20} 
                      color={index === 0 ? '#ddd' : '#666'} 
                    />
                  </TouchableOpacity>
                  <Text style={styles.orderNumber}>{index + 1}</Text>
                  <TouchableOpacity
                    onPress={() => handleMoveExercise(index, 'down')}
                    disabled={index === selectedExercises.length - 1}
                  >
                    <Ionicons 
                      name="chevron-down" 
                      size={20} 
                      color={index === selectedExercises.length - 1 ? '#ddd' : '#666'} 
                    />
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity
                  style={styles.exerciseInfo}
                  onPress={() => setEditingExerciseIndex(index)}
                >
                  <Text style={styles.exerciseName}>{exercise.exercise.name}</Text>
                  <Text style={styles.exerciseDetails}>
                    {exercise.targetSets} séries × {exercise.targetRepsMin}-{exercise.targetRepsMax} reps
                    {exercise.targetWeight && ` @ ${exercise.targetWeight}kg`}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveExercise(index)}
                >
                  <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}
            
            <TouchableOpacity
              style={styles.addExerciseButton}
              onPress={() => setShowExerciseModal(true)}
            >
              <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
              <Text style={styles.addExerciseText}>Ajouter un exercice</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <ExerciseSelectionModal />
      <ExerciseDetailsModal />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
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
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#eee',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  exercisesSection: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  selectedExercise: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  exerciseOrder: {
    alignItems: 'center',
    marginRight: 15,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginVertical: 5,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  exerciseDetails: {
    fontSize: 14,
    color: '#666',
  },
  removeButton: {
    padding: 10,
  },
  addExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
  },
  addExerciseText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 15,
    margin: 20,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 10,
    fontSize: 16,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
  exerciseItemTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  exerciseItemTag: {
    fontSize: 12,
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 5,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  detailsForm: {
    padding: 20,
  },
  formRow: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 15,
  },
  formField: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  fieldInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  rangeInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeFieldInput: {
    flex: 1,
  },
  rangeSeparator: {
    marginHorizontal: 8,
    fontSize: 16,
    color: '#666',
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  doneButton: {
    backgroundColor: '#007AFF',
    margin: 20,
    marginTop: 10,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
