import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

// Import des écrans
import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import DashboardScreen from '../screens/DashboardScreen';
import WorkoutsScreen from '../screens/WorkoutsScreen';
import ProgramsScreen from '../screens/ProgramsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExerciseDetailsScreen from '../screens/exercises/ExerciseDetailsScreen';
import CreateExerciseScreen from '../screens/exercises/CreateExerciseScreen';
import WorkoutSessionScreen from '../screens/workout/WorkoutSessionScreen';
import StatisticsScreen from '../screens/StatisticsScreen';
import CreateProgramScreen from '../screens/programs/CreateProgramScreen';
import CreateWorkoutScreen from '../screens/workouts/CreateWorkoutScreen';
import EditWorkoutScreen from '../screens/workout/EditWorkoutScreen';
import HistoryScreen from '../screens/statistics/HistoryScreen';

// Types
import { RootStackParamList, BottomTabParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<BottomTabParamList>();

// Bottom Tab Navigator
function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';

          if (route.name === 'Dashboard') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Workouts') {
            iconName = focused ? 'barbell' : 'barbell-outline';
          } else if (route.name === 'Programs') {
            iconName = focused ? 'list' : 'list-outline';
          } else if (route.name === 'History') {
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen} 
        options={{ title: 'Tableau de bord' }}
      />
      <Tab.Screen 
        name="Workouts" 
        component={WorkoutsScreen}
        options={{ title: 'Entraînements' }}
      />
      <Tab.Screen 
        name="Programs" 
        component={ProgramsScreen}
        options={{ title: 'Programmes' }}
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen}
        options={{ title: 'Historique' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Profil' }}
      />
    </Tab.Navigator>
  );
}

// Root Stack Navigator
export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    // Vous pouvez créer un écran de chargement ici
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#007AFF',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {user ? (
          // Écrans pour utilisateurs connectés
          <>
            <Stack.Screen 
              name="Main" 
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="ExerciseDetails" 
              component={ExerciseDetailsScreen}
              options={{ 
                title: 'Détails de l\'exercice',
                headerStyle: {
                  backgroundColor: '#007AFF',
                },
                headerTintColor: '#fff',
              }}
            />
            <Stack.Screen 
              name="WorkoutSession" 
              component={WorkoutSessionScreen}
              options={{ 
                title: 'Séance d\'entraînement',
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="Statistics" 
              component={StatisticsScreen}
              options={{ 
                title: 'Statistiques',
              }}
            />
            <Stack.Screen 
              name="ProgramDetails" 
              component={ProgramsScreen}
              options={{ 
                title: 'Détails du programme',
              }}
            />
            <Stack.Screen 
              name="CreateProgram" 
              component={CreateProgramScreen}
              options={{ 
                title: 'Créer un programme',
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="CreateExercise" 
              component={CreateExerciseScreen}
              options={{ 
                title: 'Créer un exercice',
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="CreateWorkout" 
              component={CreateWorkoutScreen}
              options={{ 
                title: 'Créer une séance',
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="EditWorkout" 
              component={EditWorkoutScreen}
              options={{ 
                title: 'Modifier la séance',
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="History" 
              component={HistoryScreen}
              options={{ 
                title: 'Historique',
                headerShown: false,
              }}
            />
          </>
        ) : (
          // Écrans d'authentification
          <>
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{ 
                title: 'Connexion',
                headerShown: false 
              }}
            />
            <Stack.Screen 
              name="SignUp" 
              component={SignUpScreen}
              options={{ 
                title: 'Inscription',
                headerShown: false 
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
