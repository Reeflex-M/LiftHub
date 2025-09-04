import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { exerciseService } from '../../services/exerciseService';
import { Exercise, RootStackParamList } from '../../types';

type ExerciseDetailsRouteProp = RouteProp<RootStackParamList, 'ExerciseDetails'>;
type ExerciseDetailsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ExerciseDetails'>;

export default function ExerciseDetailsScreen() {
  const route = useRoute<ExerciseDetailsRouteProp>();
  const navigation = useNavigation<ExerciseDetailsNavigationProp>();
  const { user } = useAuth();
  
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExercise();
  }, [route.params.exerciseId]);

  const loadExercise = async () => {
    try {
      setLoading(true);
      const data = await exerciseService.getExerciseById(route.params.exerciseId);
      setExercise(data);
    } catch (error) {
      console.error('Error loading exercise:', error);
      Alert.alert('Erreur', 'Impossible de charger l\'exercice');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (exercise) {
      navigation.navigate('EditExercise' as any, { exerciseId: exercise.id });
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Supprimer l\'exercice',
      'Êtes-vous sûr de vouloir supprimer cet exercice personnalisé ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              if (exercise) {
                await exerciseService.deleteCustomExercise(exercise.id);
                navigation.goBack();
              }
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer l\'exercice');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!exercise) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header avec image */}
      {exercise.image_url ? (
        <Image source={{ uri: exercise.image_url }} style={styles.exerciseImage} />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Ionicons name="image-outline" size={60} color="#ccc" />
        </View>
      )}

      {/* Contenu principal */}
      <View style={styles.content}>
        {/* Titre et badge */}
        <View style={styles.header}>
          <Text style={styles.title}>{exercise.name}</Text>
          {exercise.is_custom && (
            <View style={styles.customBadge}>
              <Text style={styles.customBadgeText}>Personnalisé</Text>
            </View>
          )}
        </View>

        {/* Type d'exercice */}
        <View style={styles.typeContainer}>
          <Ionicons 
            name={exercise.exercise_type === 'strength' ? 'barbell' : 
                  exercise.exercise_type === 'cardio' ? 'heart' : 'body'}
            size={20} 
            color="#007AFF" 
          />
          <Text style={styles.typeText}>
            {exercise.exercise_type === 'strength' ? 'Force' :
             exercise.exercise_type === 'cardio' ? 'Cardio' : 'Flexibilité'}
          </Text>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{exercise.description}</Text>
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={styles.instructions}>{exercise.instructions}</Text>
        </View>

        {/* Muscles ciblés */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Muscles ciblés</Text>
          <View style={styles.muscleGroups}>
            {exercise.muscle_groups.map((muscle, index) => (
              <View key={index} style={styles.muscleTag}>
                <Text style={styles.muscleText}>{muscle}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Équipement */}
        {exercise.equipment.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Équipement nécessaire</Text>
            <View style={styles.equipmentList}>
              {exercise.equipment.map((item, index) => (
                <View key={index} style={styles.equipmentItem}>
                  <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                  <Text style={styles.equipmentText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Vidéo */}
        {exercise.video_url && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vidéo de démonstration</Text>
            <TouchableOpacity style={styles.videoButton}>
              <Ionicons name="play-circle" size={24} color="#fff" />
              <Text style={styles.videoButtonText}>Voir la vidéo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Actions pour exercices personnalisés */}
        {exercise.is_custom && exercise.created_by === user?.id && (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
              <Ionicons name="pencil" size={20} color="#007AFF" />
              <Text style={styles.editButtonText}>Modifier</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
              <Ionicons name="trash" size={20} color="#FF3B30" />
              <Text style={styles.deleteButtonText}>Supprimer</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bouton pour ajouter à un entraînement */}
        <TouchableOpacity style={styles.addToWorkoutButton}>
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addToWorkoutButtonText}>
            Ajouter à un entraînement
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  exerciseImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: 250,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  customBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 10,
  },
  customBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  typeText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 8,
    fontWeight: '500',
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  instructions: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  muscleGroups: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  muscleTag: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
  },
  muscleText: {
    color: '#2196F3',
    fontSize: 14,
    fontWeight: '500',
  },
  equipmentList: {
    marginTop: 5,
  },
  equipmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  equipmentText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 10,
  },
  videoButton: {
    backgroundColor: '#FF9800',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
  },
  videoButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  actions: {
    flexDirection: 'row',
    marginVertical: 20,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 10,
    marginRight: 10,
  },
  editButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 5,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 10,
  },
  deleteButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 5,
  },
  addToWorkoutButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  addToWorkoutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
});
