import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { programService } from '../services/programService';
import { Program, RootStackParamList } from '../types';

type ProgramsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ProgramsScreen() {
  const navigation = useNavigation<ProgramsScreenNavigationProp>();
  const { user } = useAuth();
  
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const data = await programService.getUserPrograms(user.id);
      setPrograms(data);
    } catch (error) {
      console.error('Error loading programs:', error);
      Alert.alert('Erreur', 'Impossible de charger les programmes');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrograms();
    setRefreshing(false);
  };

  const handleActivateProgram = async (programId: string, currentlyActive: boolean) => {
    if (!user) return;

    try {
      await programService.toggleProgramActive(programId, user.id, !currentlyActive);
      await loadPrograms();
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier le programme');
    }
  };

  const handleDeleteProgram = (program: Program) => {
    Alert.alert(
      'Supprimer le programme',
      `Êtes-vous sûr de vouloir supprimer "${program.name}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await programService.deleteProgram(program.id);
              await loadPrograms();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer le programme');
            }
          },
        },
      ]
    );
  };

  const renderProgramItem = ({ item }: { item: Program }) => (
    <TouchableOpacity
      style={styles.programCard}
      onPress={() => navigation.navigate('ProgramDetails', { programId: item.id })}
    >
      <View style={styles.programHeader}>
        <View style={styles.programInfo}>
          <Text style={styles.programName}>{item.name}</Text>
          {item.is_active && (
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Actif</Text>
            </View>
          )}
        </View>
        
        <TouchableOpacity
          onPress={() => handleActivateProgram(item.id, item.is_active)}
          style={styles.activateButton}
        >
          <Ionicons 
            name={item.is_active ? "checkmark-circle" : "checkmark-circle-outline"} 
            size={24} 
            color={item.is_active ? "#4CAF50" : "#999"} 
          />
        </TouchableOpacity>
      </View>
      
      <Text style={styles.programDescription} numberOfLines={2}>
        {item.description}
      </Text>
      
      <View style={styles.programDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="calendar-outline" size={16} color="#666" />
          <Text style={styles.detailText}>{item.duration_weeks} semaines</Text>
        </View>
        
        <View style={styles.detailItem}>
          <Ionicons name="fitness-outline" size={16} color="#666" />
          <Text style={styles.detailText}>
            {item.difficulty_level === 'easy' ? 'Facile' :
             item.difficulty_level === 'medium' ? 'Moyen' :
             item.difficulty_level === 'hard' ? 'Difficile' : 'Expert'}
          </Text>
        </View>
        
        <View style={styles.detailItem}>
          <Ionicons name="list-outline" size={16} color="#666" />
          <Text style={styles.detailText}>
            {item.workouts?.length || 0} séances
          </Text>
        </View>
      </View>
      
      <View style={styles.programActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('ProgramDetails', { programId: item.id })}
        >
          <Ionicons name="eye-outline" size={20} color="#007AFF" />
          <Text style={styles.actionText}>Voir</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {}}
        >
          <Ionicons name="copy-outline" size={20} color="#FF9800" />
          <Text style={[styles.actionText, { color: '#FF9800' }]}>Dupliquer</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeleteProgram(item)}
        >
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          <Text style={[styles.actionText, { color: '#FF3B30' }]}>Supprimer</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={programs}
        renderItem={renderProgramItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="albums-outline" size={60} color="#ccc" />
            <Text style={styles.emptyTitle}>Aucun programme</Text>
            <Text style={styles.emptySubtitle}>
              Créez votre premier programme d'entraînement
            </Text>
            
            <TouchableOpacity
              style={styles.createButtonEmpty}
              onPress={() => navigation.navigate('CreateProgram')}
            >
              <Ionicons name="add-circle" size={24} color="#fff" />
              <Text style={styles.createButtonText}>Créer un programme</Text>
            </TouchableOpacity>
          </View>
        }
      />
      
      {programs.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateProgram')}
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
    paddingVertical: 10,
    flexGrow: 1,
  },
  programCard: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  programHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  programInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  programName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  activeBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  activeBadgeText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
  },
  activateButton: {
    padding: 4,
  },
  programDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  programDetails: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  detailText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
  },
  programActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  actionText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
    fontWeight: '500',
  },
  emptyState: {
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
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  createButtonEmpty: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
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
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
});
