import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { exerciseService } from '../../services/exerciseService';
import { RootStackParamList } from '../../types';

type CreateExerciseNavigationProp = NativeStackNavigationProp<RootStackParamList>;

const MUSCLE_GROUPS = [
  'Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 
  'Quadriceps', 'Ischio-jambiers', 'Mollets', 'Abdominaux', 
  'Fessiers', 'Avant-bras', 'Trapèzes'
];

const EQUIPMENT = [
  'Aucun', 'Haltères', 'Barre', 'Élastiques', 'Machine', 
  'Poulie', 'Kettlebell', 'TRX', 'Swiss Ball'
];

export default function CreateExerciseScreen() {
  const navigation = useNavigation<CreateExerciseNavigationProp>();
  const { user } = useAuth();
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [exerciseType, setExerciseType] = useState<'strength' | 'cardio' | 'flexibility'>('strength');
  const [selectedMuscleGroups, setSelectedMuscleGroups] = useState<string[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleMuscleGroup = (group: string) => {
    setSelectedMuscleGroups(prev =>
      prev.includes(group)
        ? prev.filter(g => g !== group)
        : [...prev, group]
    );
  };

  const toggleEquipment = (equip: string) => {
    setSelectedEquipment(prev =>
      prev.includes(equip)
        ? prev.filter(e => e !== equip)
        : [...prev, equip]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un nom pour l\'exercice');
      return;
    }

    if (selectedMuscleGroups.length === 0) {
      Alert.alert('Erreur', 'Veuillez sélectionner au moins un groupe musculaire');
      return;
    }

    if (!user) return;

    try {
      setSaving(true);
      
      await exerciseService.createExercise({
        name: name.trim(),
        description: description.trim(),
        exercise_type: exerciseType,
        muscle_groups: selectedMuscleGroups,
        equipment: selectedEquipment,
        instructions,
        is_custom: true,
        created_by: user.id,
      });

      Alert.alert('Succès', 'Exercice créé avec succès', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Error creating exercise:', error);
      Alert.alert('Erreur', 'Impossible de créer l\'exercice');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nouvel exercice</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <Text style={styles.saveButton}>Enregistrer</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          {/* Nom de l'exercice */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nom de l'exercice *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Développé couché"
              placeholderTextColor="#999"
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez brièvement l'exercice"
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Type d'exercice */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Type d'exercice</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  exerciseType === 'strength' && styles.typeButtonActive
                ]}
                onPress={() => setExerciseType('strength')}
              >
                <Ionicons
                  name="barbell"
                  size={24}
                  color={exerciseType === 'strength' ? '#fff' : '#666'}
                />
                <Text style={[
                  styles.typeButtonText,
                  exerciseType === 'strength' && styles.typeButtonTextActive
                ]}>Force</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  exerciseType === 'cardio' && styles.typeButtonActive
                ]}
                onPress={() => setExerciseType('cardio')}
              >
                <Ionicons
                  name="heart"
                  size={24}
                  color={exerciseType === 'cardio' ? '#fff' : '#666'}
                />
                <Text style={[
                  styles.typeButtonText,
                  exerciseType === 'cardio' && styles.typeButtonTextActive
                ]}>Cardio</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  exerciseType === 'flexibility' && styles.typeButtonActive
                ]}
                onPress={() => setExerciseType('flexibility')}
              >
                <Ionicons
                  name="body"
                  size={24}
                  color={exerciseType === 'flexibility' ? '#fff' : '#666'}
                />
                <Text style={[
                  styles.typeButtonText,
                  exerciseType === 'flexibility' && styles.typeButtonTextActive
                ]}>Flexibilité</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Groupes musculaires */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Groupes musculaires *</Text>
            <View style={styles.tagsContainer}>
              {MUSCLE_GROUPS.map(group => (
                <TouchableOpacity
                  key={group}
                  style={[
                    styles.tag,
                    selectedMuscleGroups.includes(group) && styles.tagActive
                  ]}
                  onPress={() => toggleMuscleGroup(group)}
                >
                  <Text style={[
                    styles.tagText,
                    selectedMuscleGroups.includes(group) && styles.tagTextActive
                  ]}>{group}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Équipement */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Équipement nécessaire</Text>
            <View style={styles.tagsContainer}>
              {EQUIPMENT.map(equip => (
                <TouchableOpacity
                  key={equip}
                  style={[
                    styles.tag,
                    selectedEquipment.includes(equip) && styles.tagActive
                  ]}
                  onPress={() => toggleEquipment(equip)}
                >
                  <Text style={[
                    styles.tagText,
                    selectedEquipment.includes(equip) && styles.tagTextActive
                  ]}>{equip}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Instructions */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Instructions</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Étapes pour réaliser l'exercice correctement"
              placeholderTextColor="#999"
              multiline
              numberOfLines={5}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50, // Augmenté pour éviter la barre de statut sur mobile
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
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 24,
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
    minHeight: 100,
    textAlignVertical: 'top',
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  tagActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  tagText: {
    fontSize: 14,
    color: '#666',
  },
  tagTextActive: {
    color: '#fff',
  },
});
