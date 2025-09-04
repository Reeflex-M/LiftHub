import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuth } from '../../contexts/AuthContext';
import { sessionService } from '../../services/sessionService';
import { exerciseService } from '../../services/exerciseService';
import { RootStackParamList, WorkoutSession, Exercise } from '../../types';

type HistoryNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ExerciseProgress {
  date: string;
  weight: number;
  reps: number;
  volume: number; // weight × reps
}

interface SessionSummary {
  session: WorkoutSession;
  totalExercises: number;
  totalSets: number;
  totalVolume: number;
}

export default function HistoryScreen() {
  const navigation = useNavigation<HistoryNavigationProp>();
  const { user } = useAuth();
  
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [exerciseProgress, setExerciseProgress] = useState<ExerciseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Charger l'historique des sessions
      const sessionData = await sessionService.getUserSessions(user.id);
      
      // Calculer les statistiques pour chaque session
      const sessionSummaries: SessionSummary[] = await Promise.all(
        sessionData.map(async (session) => {
          const fullSession = await sessionService.getSession(session.id);
          const sets = fullSession?.exercise_sets || [];
          
          const totalVolume = sets.reduce((sum, set) => {
            return sum + (set.completed ? set.weight_used * set.reps_completed : 0);
          }, 0);
          
          const uniqueExercises = new Set(sets.map(s => s.exercise_id));
          
          return {
            session,
            totalExercises: uniqueExercises.size,
            totalSets: sets.filter(s => s.completed).length,
            totalVolume: Math.round(totalVolume),
          };
        })
      );
      
      setSessions(sessionSummaries);
      
      // Charger la liste des exercices
      const exerciseData = await exerciseService.getAllExercises(user.id);
      setExercises(exerciseData);
      
    } catch (error: any) {
      console.error('Error loading history:', error);
      Alert.alert(
        'Erreur', 
        'Impossible de charger l\'historique. Vérifiez votre connexion.',
        [{ text: 'Réessayer', onPress: loadData }, { text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const loadExerciseProgress = async (exercise: Exercise) => {
    if (!user) return;
    
    try {
      const progressData = await sessionService.getExerciseProgression(
        user.id,
        exercise.id,
        50 // Charger les 50 dernières performances
      );
      
      // Transformer les données pour le graphique
      const chartData: ExerciseProgress[] = progressData.map((item: any) => ({
        date: item.date,
        weight: item.max_weight,
        reps: item.avg_reps,
        volume: item.total_volume,
      }));
      
      setExerciseProgress(chartData.reverse()); // Inverser pour avoir la chronologie
      setSelectedExercise(exercise);
      setShowExerciseModal(true);
    } catch (error: any) {
      console.error('Error loading exercise progress:', error);
      Alert.alert('Erreur', 'Impossible de charger la progression');
    }
  };

  const getFilteredSessions = () => {
    const now = new Date();
    const filterDate = new Date();
    
    switch (timeFilter) {
      case 'week':
        filterDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        filterDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        filterDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    return sessions.filter(s => 
      new Date(s.session.started_at) >= filterDate
    );
  };

  const renderSessionItem = ({ item }: { item: SessionSummary }) => (
    <TouchableOpacity style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <View>
          <Text style={styles.sessionTitle}>{item.session.workout?.name}</Text>
          <Text style={styles.sessionDate}>
            {format(parseISO(item.session.started_at), 'EEEE d MMMM yyyy', { locale: fr })}
          </Text>
        </View>
        {item.session.rating && (
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.ratingText}>{item.session.rating}/5</Text>
          </View>
        )}
      </View>
      
      <View style={styles.sessionStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.session.duration_minutes || 0}</Text>
          <Text style={styles.statLabel}>minutes</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.totalExercises}</Text>
          <Text style={styles.statLabel}>exercices</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.totalSets}</Text>
          <Text style={styles.statLabel}>séries</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.totalVolume}</Text>
          <Text style={styles.statLabel}>kg total</Text>
        </View>
      </View>
      
      {item.session.notes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesText}>{item.session.notes}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const ExerciseProgressModal = () => {
    if (!selectedExercise || exerciseProgress.length === 0) return null;
    
    const chartData = {
      labels: exerciseProgress.slice(-7).map(p => format(parseISO(p.date), 'd/M')),
      datasets: [
        {
          data: exerciseProgress.slice(-7).map(p => p.weight),
          color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };
    
    const maxVolume = Math.max(...exerciseProgress.map(p => p.volume));
    
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showExerciseModal}
        onRequestClose={() => setShowExerciseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedExercise.name}</Text>
              <TouchableOpacity onPress={() => setShowExerciseModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              <Text style={styles.chartTitle}>Évolution du poids (kg)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <LineChart
                  data={chartData}
                  width={Math.max(350, exerciseProgress.slice(-7).length * 60)}
                  height={200}
                  yAxisSuffix="kg"
                  chartConfig={{
                    backgroundColor: '#fff',
                    backgroundGradientFrom: '#fff',
                    backgroundGradientTo: '#fff',
                    decimalPlaces: 1,
                    color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    style: {
                      borderRadius: 16,
                    },
                    propsForDots: {
                      r: '6',
                      strokeWidth: '2',
                      stroke: '#ffa726',
                    },
                  }}
                  bezier
                  style={{
                    marginVertical: 8,
                    borderRadius: 16,
                  }}
                />
              </ScrollView>
              
              <Text style={styles.chartTitle}>Historique des performances</Text>
              <View style={styles.performanceList}>
                {exerciseProgress.slice(-10).reverse().map((perf, index) => (
                  <View key={index} style={styles.performanceItem}>
                    <Text style={styles.performanceDate}>
                      {format(parseISO(perf.date), 'd MMM yyyy', { locale: fr })}
                    </Text>
                    <View style={styles.performanceStats}>
                      <Text style={styles.performanceValue}>
                        {perf.weight}kg × {Math.round(perf.reps)} reps
                      </Text>
                      <Text style={styles.performanceVolume}>
                        Volume: {perf.volume}kg
                      </Text>
                    </View>
                    <View style={styles.volumeBar}>
                      <View 
                        style={[
                          styles.volumeBarFill,
                          { width: `${(perf.volume / maxVolume) * 100}%` }
                        ]} 
                      />
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  const filteredSessions = getFilteredSessions();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Historique</Text>
        <View style={styles.filterContainer}>
          {['week', 'month', 'year'].map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterButton,
                timeFilter === filter && styles.filterButtonActive
              ]}
              onPress={() => setTimeFilter(filter as any)}
            >
              <Text style={[
                styles.filterButtonText,
                timeFilter === filter && styles.filterButtonTextActive
              ]}>
                {filter === 'week' ? '7j' : filter === 'month' ? '30j' : '1an'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Bouton pour voir la progression par exercice */}
        <TouchableOpacity
          style={styles.progressButton}
          onPress={() => {
            // Ouvrir un modal pour sélectionner un exercice
            navigation.navigate('ExerciseProgress' as any);
          }}
        >
          <View style={styles.progressButtonContent}>
            <Ionicons name="analytics" size={24} color="#007AFF" />
            <Text style={styles.progressButtonText}>Voir la progression par exercice</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#007AFF" />
        </TouchableOpacity>

        {/* Liste des exercices pour voir la progression */}
        <View style={styles.exercisesSection}>
          <Text style={styles.sectionTitle}>Progression par exercice</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {exercises.slice(0, 10).map((exercise) => (
              <TouchableOpacity
                key={exercise.id}
                style={styles.exerciseCard}
                onPress={() => loadExerciseProgress(exercise)}
              >
                <Text style={styles.exerciseCardName}>{exercise.name}</Text>
                <Ionicons name="trending-up" size={20} color="#4CAF50" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Liste des sessions */}
        <Text style={styles.sectionTitle}>Sessions récentes</Text>
        {filteredSessions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Aucune session trouvée</Text>
          </View>
        ) : (
          filteredSessions.map((session, index) => (
            <View key={session.session.id}>
              {renderSessionItem({ item: session })}
            </View>
          ))
        )}
      </ScrollView>

      <ExerciseProgressModal />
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
    backgroundColor: '#fff',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 2,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  filterButtonActive: {
    backgroundColor: '#fff',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  progressButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    margin: 20,
    marginBottom: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  progressButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressButtonText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 10,
  },
  exercisesSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginHorizontal: 20,
    marginBottom: 10,
  },
  exerciseCard: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginLeft: 20,
    marginRight: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  exerciseCardName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  sessionCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 14,
    color: '#666',
    textTransform: 'capitalize',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    color: '#F57C00',
    marginLeft: 4,
    fontWeight: '600',
  },
  sessionStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  notesContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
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
  modalBody: {
    padding: 20,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  performanceList: {
    marginTop: 10,
  },
  performanceItem: {
    marginBottom: 15,
  },
  performanceDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  performanceStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  performanceVolume: {
    fontSize: 12,
    color: '#666',
  },
  volumeBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  volumeBarFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
});
