import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useAuth } from '../contexts/AuthContext';
import { sessionService, statsService } from '../services/sessionService';
import { exerciseService } from '../services/exerciseService';
import { RootStackParamList, UserStats, Exercise } from '../types';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { fr } from 'date-fns/locale';

type StatisticsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Statistics'>;

const screenWidth = Dimensions.get('window').width;

const chartConfig = {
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
    stroke: '#007AFF',
  },
};

export default function StatisticsScreen() {
  const navigation = useNavigation<StatisticsNavigationProp>();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  
  // Données statistiques
  const [workoutStats, setWorkoutStats] = useState({
    totalSessions: 0,
    totalDuration: 0,
    averageDuration: 0,
    averageRating: 0,
  });
  
  const [weightHistory, setWeightHistory] = useState<UserStats[]>([]);
  const [weeklyWorkouts, setWeeklyWorkouts] = useState<number[]>([]);
  const [exerciseProgression, setExerciseProgression] = useState<any[]>([]);

  useEffect(() => {
    loadStatistics();
    loadExercises();
  }, [selectedPeriod]);

  useEffect(() => {
    if (selectedExercise) {
      loadExerciseProgression();
    }
  }, [selectedExercise]);

  const loadStatistics = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Période sélectionnée
      const now = new Date();
      let from: Date;
      
      switch (selectedPeriod) {
        case 'week':
          from = subDays(now, 7);
          break;
        case 'month':
          from = subDays(now, 30);
          break;
        case 'year':
          from = subDays(now, 365);
          break;
      }

      // Statistiques des entraînements
      const stats = await sessionService.getWorkoutStats(user.id, { from, to: now });
      setWorkoutStats(stats);

      // Historique du poids
      const weight = await statsService.getWeightHistory(user.id, 30);
      setWeightHistory(weight);

      // Entraînements par semaine
      await loadWeeklyWorkouts();
      
    } catch (error) {
      console.error('Error loading statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExercises = async () => {
    if (!user) return;

    try {
      const data = await exerciseService.getAllExercises(user.id);
      setExercises(data.filter(e => e.exercise_type === 'strength'));
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const loadWeeklyWorkouts = async () => {
    if (!user) return;

    try {
      const sessions = await sessionService.getUserSessions(user.id, 30);
      
      // Compter les séances par jour de la semaine actuelle
      const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });
      const daysOfWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });
      
      const counts = daysOfWeek.map(day => {
        return sessions.filter(session => {
          const sessionDate = new Date(session.started_at);
          return format(sessionDate, 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd');
        }).length;
      });
      
      setWeeklyWorkouts(counts);
    } catch (error) {
      console.error('Error loading weekly workouts:', error);
    }
  };

  const loadExerciseProgression = async () => {
    if (!user || !selectedExercise) return;

    try {
      const progression = await sessionService.getExerciseProgression(
        user.id,
        selectedExercise.id,
        10
      );
      setExerciseProgression(progression);
    } catch (error) {
      console.error('Error loading exercise progression:', error);
    }
  };

  const renderWeightChart = () => {
    if (weightHistory.length < 2) return null;

    const data = {
      labels: weightHistory.slice(0, 7).reverse().map(w => 
        format(new Date(w.date), 'dd/MM')
      ),
      datasets: [{
        data: weightHistory.slice(0, 7).reverse().map(w => w.weight || 0),
      }],
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Évolution du poids</Text>
        <LineChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={chartConfig}
          bezier
          style={styles.chart}
        />
      </View>
    );
  };

  const renderWeeklyChart = () => {
    const data = {
      labels: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
      datasets: [{
        data: weeklyWorkouts.length === 7 ? weeklyWorkouts : [0, 0, 0, 0, 0, 0, 0],
      }],
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Entraînements cette semaine</Text>
        <BarChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
          }}
          style={styles.chart}
          showValuesOnTopOfBars
        />
      </View>
    );
  };

  const renderProgressionChart = () => {
    if (!selectedExercise || exerciseProgression.length < 2) return null;

    const data = {
      labels: exerciseProgression.slice(-6).map(p => 
        format(new Date(p.date), 'dd/MM')
      ),
      datasets: [{
        data: exerciseProgression.slice(-6).map(p => p.max_weight || 0),
      }],
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>
          Progression - {selectedExercise.name}
        </Text>
        <LineChart
          data={data}
          width={screenWidth - 40}
          height={220}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(255, 152, 0, ${opacity})`,
          }}
          bezier
          style={styles.chart}
        />
      </View>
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
    <ScrollView style={styles.container}>
      {/* Header avec période */}
      <View style={styles.header}>
        <Text style={styles.title}>Statistiques</Text>
        <View style={styles.periodSelector}>
          {['week', 'month', 'year'].map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period as any)}
            >
              <Text
                style={[
                  styles.periodText,
                  selectedPeriod === period && styles.periodTextActive,
                ]}
              >
                {period === 'week' ? 'Semaine' : 
                 period === 'month' ? 'Mois' : 'Année'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Statistiques générales */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="calendar" size={28} color="#007AFF" />
          <Text style={styles.statNumber}>{workoutStats.totalSessions}</Text>
          <Text style={styles.statLabel}>Séances</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="time" size={28} color="#4CAF50" />
          <Text style={styles.statNumber}>
            {Math.round(workoutStats.totalDuration / 60)}h
          </Text>
          <Text style={styles.statLabel}>Temps total</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={28} color="#FF9800" />
          <Text style={styles.statNumber}>
            {workoutStats.averageDuration.toFixed(0)} min
          </Text>
          <Text style={styles.statLabel}>Durée moy.</Text>
        </View>
        
        <View style={styles.statCard}>
          <Ionicons name="star" size={28} color="#FFD700" />
          <Text style={styles.statNumber}>
            {workoutStats.averageRating.toFixed(1)}
          </Text>
          <Text style={styles.statLabel}>Note moy.</Text>
        </View>
      </View>

      {/* Graphiques */}
      {renderWeeklyChart()}
      {renderWeightChart()}

      {/* Sélection d'exercice pour progression */}
      <View style={styles.exerciseSelector}>
        <Text style={styles.sectionTitle}>Progression par exercice</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {exercises.map((exercise) => (
            <TouchableOpacity
              key={exercise.id}
              style={[
                styles.exerciseChip,
                selectedExercise?.id === exercise.id && styles.exerciseChipActive,
              ]}
              onPress={() => setSelectedExercise(exercise)}
            >
              <Text
                style={[
                  styles.exerciseChipText,
                  selectedExercise?.id === exercise.id && styles.exerciseChipTextActive,
                ]}
              >
                {exercise.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {renderProgressionChart()}

      {/* Records personnels */}
      <View style={styles.recordsSection}>
        <Text style={styles.sectionTitle}>Records personnels</Text>
        <View style={styles.recordsList}>
          <View style={styles.recordItem}>
            <Text style={styles.recordExercise}>Développé couché</Text>
            <Text style={styles.recordValue}>80 kg</Text>
          </View>
          <View style={styles.recordItem}>
            <Text style={styles.recordExercise}>Squat</Text>
            <Text style={styles.recordValue}>100 kg</Text>
          </View>
          <View style={styles.recordItem}>
            <Text style={styles.recordExercise}>Soulevé de terre</Text>
            <Text style={styles.recordValue}>120 kg</Text>
          </View>
        </View>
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
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 3,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  periodText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  periodTextActive: {
    color: '#007AFF',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    margin: '1%',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  chartContainer: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  exerciseSelector: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  exerciseChip: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },
  exerciseChipActive: {
    backgroundColor: '#007AFF',
  },
  exerciseChipText: {
    fontSize: 14,
    color: '#666',
  },
  exerciseChipTextActive: {
    color: '#fff',
  },
  recordsSection: {
    margin: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  recordsList: {
    marginTop: 10,
  },
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  recordExercise: {
    fontSize: 16,
    color: '#333',
  },
  recordValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
});
