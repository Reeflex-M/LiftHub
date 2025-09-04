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
import { programService } from '../../services/programService';
import { RootStackParamList } from '../../types';

type CreateProgramNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CreateProgramScreen() {
  const navigation = useNavigation<CreateProgramNavigationProp>();
  const { user } = useAuth();
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [durationWeeks, setDurationWeeks] = useState('4');
  const [sessionsPerWeek, setSessionsPerWeek] = useState('3');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'expert'>('medium');
  const [goal, setGoal] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un nom pour le programme');
      return;
    }

    if (!user) return;

    try {
      setSaving(true);
      
      await programService.createProgram({
        name: name.trim(),
        description: description.trim(),
        duration_weeks: parseInt(durationWeeks),
        difficulty_level: difficulty,
        user_id: user.id,
        is_active: false,
        is_template: false,
      });

      Alert.alert('Succès', 'Programme créé avec succès', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Error creating program:', error);
      Alert.alert('Erreur', 'Impossible de créer le programme');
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
          <Text style={styles.headerTitle}>Nouveau programme</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <Text style={styles.saveButton}>Créer</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          {/* Nom du programme */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nom du programme *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Programme force débutant"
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
              placeholder="Décrivez les objectifs et le contenu du programme"
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Objectif */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Objectif principal</Text>
            <TextInput
              style={styles.input}
              value={goal}
              onChangeText={setGoal}
              placeholder="Ex: Prise de masse, perte de poids, endurance..."
              placeholderTextColor="#999"
            />
          </View>

          {/* Durée et fréquence */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.label}>Durée (semaines)</Text>
              <TextInput
                style={styles.input}
                value={durationWeeks}
                onChangeText={setDurationWeeks}
                keyboardType="numeric"
                placeholder="4"
                placeholderTextColor="#999"
              />
            </View>

            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.label}>Séances par semaine</Text>
              <TextInput
                style={styles.input}
                value={sessionsPerWeek}
                onChangeText={setSessionsPerWeek}
                keyboardType="numeric"
                placeholder="3"
                placeholderTextColor="#999"
              />
            </View>
          </View>

          {/* Niveau de difficulté */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Niveau de difficulté</Text>
            <View style={styles.difficultyContainer}>
              <TouchableOpacity
                style={[
                  styles.difficultyButton,
                  difficulty === 'easy' && styles.difficultyButtonActive
                ]}
                onPress={() => setDifficulty('easy')}
              >
                <Text style={[
                  styles.difficultyButtonText,
                  difficulty === 'easy' && styles.difficultyButtonTextActive
                ]}>Facile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.difficultyButton,
                  difficulty === 'medium' && styles.difficultyButtonActive
                ]}
                onPress={() => setDifficulty('medium')}
              >
                <Text style={[
                  styles.difficultyButtonText,
                  difficulty === 'medium' && styles.difficultyButtonTextActive
                ]}>Moyen</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.difficultyButton,
                  difficulty === 'hard' && styles.difficultyButtonActive
                ]}
                onPress={() => setDifficulty('hard')}
              >
                <Text style={[
                  styles.difficultyButtonText,
                  difficulty === 'hard' && styles.difficultyButtonTextActive
                ]}>Difficile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.difficultyButton,
                  difficulty === 'expert' && styles.difficultyButtonActive
                ]}
                onPress={() => setDifficulty('expert')}
              >
                <Text style={[
                  styles.difficultyButtonText,
                  difficulty === 'expert' && styles.difficultyButtonTextActive
                ]}>Expert</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Information */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
            <Text style={styles.infoText}>
              Après la création, vous pourrez ajouter des séances d'entraînement et des exercices à votre programme.
            </Text>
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
    minHeight: 120,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  difficultyContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  difficultyButton: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
    alignItems: 'center',
  },
  difficultyButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  difficultyButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  difficultyButtonTextActive: {
    color: '#fff',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 10,
    marginTop: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 10,
    lineHeight: 20,
  },
});
