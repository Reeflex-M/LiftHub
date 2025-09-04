import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../services/supabase';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { WorkoutSession, Program } from '../types';

export default function DashboardScreen() {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [recentSessions, setRecentSessions] = useState<WorkoutSession[]>([]);
  const [activeProgram, setActiveProgram] = useState<Program | null>(null);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    thisWeekWorkouts: 0,
    totalTime: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      if (!profile) {
        setLoading(false);
        return;
      }
      
      // Charger les sessions récentes
      const { data: sessions } = await supabase
        .from('workout_sessions')
        .select(`
          *,
          workout:workouts(
            name,
            target_muscle_groups
          )
        `)
        .eq('user_id', profile.id)
        .order('started_at', { ascending: false })
        .limit(5);

      if (sessions) setRecentSessions(sessions);

      // Charger le programme actif
      const { data: program } = await supabase
        .from('programs')
        .select('*')
        .eq('user_id', profile.id)
        .eq('is_active', true)
        .single();

      if (program) setActiveProgram(program);

      // Calculer les statistiques
      const { data: allSessions } = await supabase
        .from('workout_sessions')
        .select('duration_minutes, started_at')
        .eq('user_id', profile.id);

      if (allSessions) {
        const now = new Date();
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - 7);

        const weekSessions = allSessions.filter(
          session => new Date(session.started_at) >= weekStart
        );

        setStats({
          totalWorkouts: allSessions.length,
          thisWeekWorkouts: weekSessions.length,
          totalTime: allSessions.reduce((acc, session) => acc + (session.duration_minutes || 0), 0),
        });
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header avec salutation */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Bonjour, {profile?.first_name} ! 👋
        </Text>
        <Text style={styles.subGreeting}>
          {new Date().getHours() < 12 ? 'Bonne matinée' : 
           new Date().getHours() < 18 ? 'Bon après-midi' : 'Bonne soirée'}
        </Text>
      </View>

      {/* Statistiques rapides */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="calendar" size={24} color="#007AFF" />
          <Text style={styles.statNumber}>{stats.totalWorkouts}</Text>
          <Text style={styles.statLabel}>Séances totales</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={24} color="#4CAF50" />
          <Text style={styles.statNumber}>{stats.thisWeekWorkouts}</Text>
          <Text style={styles.statLabel}>Cette semaine</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="time" size={24} color="#FF9800" />
          <Text style={styles.statNumber}>{Math.round(stats.totalTime / 60)}h</Text>
          <Text style={styles.statLabel}>Temps total</Text>
        </View>
      </View>

      {/* Programme actif */}
      {activeProgram && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Programme actif</Text>
          <TouchableOpacity style={styles.programCard}>
            <Text style={styles.programName}>{activeProgram.name}</Text>
            <Text style={styles.programInfo}>
              {activeProgram.duration_weeks} semaines • {activeProgram.difficulty_level}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bouton action rapide */}
      <TouchableOpacity style={styles.quickStartButton}>
        <Ionicons name="play-circle" size={24} color="#fff" />
        <Text style={styles.quickStartText}>Commencer un entraînement</Text>
      </TouchableOpacity>

      {/* Sessions récentes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sessions récentes</Text>
        {recentSessions.length > 0 ? (
          recentSessions.map((session) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionInfo}>
                <Text style={styles.sessionName}>
                  {session.workout?.name || 'Entraînement'}
                </Text>
                <Text style={styles.sessionDate}>
                  {format(new Date(session.started_at), 'EEEE d MMMM', { locale: fr })}
                </Text>
              </View>
              <View style={styles.sessionStats}>
                <Text style={styles.sessionDuration}>
                  {session.duration_minutes} min
                </Text>
                {session.rating && (
                  <View style={styles.ratingContainer}>
                    {[...Array(5)].map((_, i) => (
                      <Ionicons
                        key={i}
                        name="star"
                        size={12}
                        color={i < session.rating ? '#FFD700' : '#ddd'}
                      />
                    ))}
                  </View>
                )}
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>
            Aucune session récente. Commencez votre premier entraînement !
          </Text>
        )}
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
    paddingTop: 40,
    backgroundColor: '#007AFF',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  subGreeting: {
    fontSize: 16,
    color: '#E1F5FE',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    marginTop: -30,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  programCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  programName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  programInfo: {
    fontSize: 14,
    color: '#666',
  },
  quickStartButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 20,
    padding: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 3.84,
    elevation: 5,
  },
  quickStartText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  sessionCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  sessionDate: {
    fontSize: 14,
    color: '#666',
  },
  sessionStats: {
    alignItems: 'flex-end',
  },
  sessionDuration: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 5,
  },
  ratingContainer: {
    flexDirection: 'row',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
  },
});
