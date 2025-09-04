import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../services/supabase';
import { workoutService } from '../../services/programService';
import { RootStackParamList, Workout } from '../../types';

type WorkoutsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function WorkoutListScreen() {
  const navigation = useNavigation<WorkoutsNavigationProp>();
  const { user } = useAuth();
  
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      // Charger toutes les séances de l'utilisateur
      const { data, error } = await supabase
        .from('workouts')
        .select(`
          *,
          workout_exercises(
            id,
            exercise:exercises(name)
          ),
          program:programs(
            name
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setWorkouts(data || []);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkouts();
    setRefreshing(false);
  };

  const handleStartWorkout = (workout: Workout) => {
    navigation.navigate('WorkoutSession', { workoutId: workout.id });
  };
  
  const handleEditWorkout = (workout: Workout) => {
    navigation.navigate('EditWorkout', { workoutId: workout.id });
  };

  const handleDeleteWorkout = (workout: Workout) => {
    Alert.alert(
      'Supprimer la séance',
      `Êtes-vous sûr de vouloir supprimer "${workout.name}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await workoutService.deleteWorkout(workout.id);
              loadWorkouts();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer la séance');
            }
          },
        },
      ]
    );
  };

  const renderWorkoutItem = ({ item }: { item: Workout }) => {
    const exerciseCount = item.workout_exercises?.length || 0;
    
    return (
      <TouchableOpacity
        style={styles.workoutCard}
        onPress={() => handleStartWorkout(item)}
        onLongPress={() => handleDeleteWorkout(item)}
      >
        <View style={styles.workoutHeader}>
          <View style={styles.workoutInfo}>
            <Text style={styles.workoutName}>{item.name}</Text>
            {item.description && (
              <Text style={styles.workoutDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => handleEditWorkout(item)}
            >
              <Ionicons name="pencil" size={24} color="#666" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.startButton}
              onPress={() => handleStartWorkout(item)}
            >
              <Ionicons name="play-circle" size={40} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.workoutStats}>
          <View style={styles.stat}>
            <Ionicons name="barbell-outline" size={16} color="#666" />
            <Text style={styles.statText}>{exerciseCount} exercices</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="time-outline" size={16} color="#666" />
            <Text style={styles.statText}>{item.estimated_duration || exerciseCount * 10} min</Text>
          </View>
          {item.target_muscle_groups && item.target_muscle_groups.length > 0 && (
            <View style={styles.stat}>
              <Ionicons name="body-outline" size={16} color="#666" />
              <Text style={styles.statText} numberOfLines={1}>
                {item.target_muscle_groups.slice(0, 2).join(', ')}
              </Text>
            </View>
          )}
        </View>
        
        {item.program && (
          <View style={styles.programTag}>
            <Text style={styles.programTagText}>Programme: {item.program.name}</Text>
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
      {workouts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="barbell-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Aucune séance créée</Text>
          <Text style={styles.emptyText}>
            Créez votre première séance d'entraînement
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('CreateWorkout', {})}
          >
            <Ionicons name="add-circle-outline" size={24} color="#fff" />
            <Text style={styles.createButtonText}>Créer une séance</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={workouts}
          renderItem={renderWorkoutItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      {/* FAB pour créer une séance */}
      {workouts.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateWorkout', {})}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}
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
  listContent: {
    paddingVertical: 15,
    paddingHorizontal: 15,
  },
  workoutCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  workoutInfo: {
    flex: 1,
    marginRight: 15,
  },
  workoutName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  workoutDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editButton: {
    padding: 8,
    marginRight: 8,
  },
  startButton: {
    padding: 5,
  },
  workoutStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 4,
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  programTag: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  programTagText: {
    fontSize: 12,
    color: '#2196F3',
  },
  separator: {
    height: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  createButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
});
