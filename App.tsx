import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { supabase } from './utils/supabase';

// Import des écrans d'authentification
import LoginScreen from './screens/auth/LoginScreen';
import SignupScreen from './screens/auth/SignupScreen';
import ForgotPasswordScreen from './screens/auth/ForgotPasswordScreen';

// Import des écrans principaux
import HomeScreen from './screens/notes/HomePage';
import ProfileScreen from './screens/notes/ProfileScreen';
import AddNoteScreen from './screens/notes/AddNoteScreen';

// Import des écrans pour l'app de tâches (Exercice 2)
import TasksScreen from './screens/tasks/TasksScreen';
import AddTaskScreen from './screens/tasks/TasksScreen';
import EditTaskScreen from './screens/tasks/EditTaskScreen';

// Import des écrans pour la galerie photos (Exercice 3)
import GalleryScreen from './screens/gallery/GalleryScreen'; // À créer
import AddPhotoScreen from './screens/gallery/AddPhotoScreen'; // À créer

// Types pour la navigation
export type RootStackParamList = {
  // Authentification
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
  
  // Notes
  Home: undefined;
  Profile: undefined;
  AddNote: undefined;
  
  // Tâches (Exercice 2)
  Tasks: undefined;
  AddTask: undefined;
  EditTask: { taskId: string };
  
  // Galerie (Exercice 3)
  Gallery: undefined;
  AddPhoto: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifier la session au démarrage
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Session initiale:', session ? 'Connecté' : 'Non connecté');
        setSession(session);
      } catch (error) {
        console.error('Erreur lors de la vérification de la session:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Écouter les changements d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Changement d\'authentification:', event, session ? 'Connecté' : 'Déconnecté');
        setSession(session);
        
        // Gérer les événements spécifiques
        switch (event) {
          case 'SIGNED_IN':
            console.log('Utilisateur connecté:', session?.user?.email);
            break;
          case 'SIGNED_OUT':
            console.log('Utilisateur déconnecté');
            break;
          case 'USER_UPDATED':
            console.log('Utilisateur mis à jour');
            break;
          case 'PASSWORD_RECOVERY':
            console.log('Récupération de mot de passe');
            break;
        }
      }
    );

    // Nettoyer l'abonnement
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Écran de chargement
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#333',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          headerShadowVisible: true,
          contentStyle: {
            backgroundColor: '#f5f5f5',
          },
        }}
      >
        {!session ? (
          // Écrans pour utilisateurs non connectés
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{
                title: 'Connexion',
                headerShown: false, // Car LoginScreen a son propre header
              }}
            />
            <Stack.Screen
              name="Signup"
              component={SignupScreen}
              options={{
                title: 'Inscription',
                headerShown: false,
              }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{
                title: 'Mot de passe oublié',
                headerShown: false,
              }}
            />
        
          </>
        ) : (
          // Écrans pour utilisateurs connectés
          <>
            {/* Notes - Application principale */}
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{
                title: 'Mes Notes',
                headerRight: () => null, // Ajouter un menu plus tard
              }}
            />
            <Stack.Screen
              name="AddNote"
              component={AddNoteScreen}
              options={{
                title: 'Nouvelle Note',
                headerShown: false, // Car AddNoteScreen a son propre header
              }}
            />
            <Stack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{
                title: 'Mon Profil',
              }}
            />

            {/* Tâches - Exercice 2 */}
            <Stack.Screen
              name="Tasks"
              component={TasksScreen}
              options={{
                title: 'Mes Tâches',
              }}
            />
            <Stack.Screen
              name="AddTask"
              component={AddTaskScreen}
              options={{
                title: 'Nouvelle Tâche',
                headerShown: false, // À définir si AddTaskScreen a son propre header
              }}
            />
            <Stack.Screen
              name="EditTask"
              component={EditTaskScreen}
              options={{
                title: 'Modifier la tâche',
                headerShown: false, // Car EditTaskScreen a son propre header
              }}
            />

            {/* Galerie - Exercice 3 */}
            <Stack.Screen
              name="Gallery"
              component={GalleryScreen}
              options={{
                title: 'Ma Galerie',
              }}
            />
            <Stack.Screen
              name="AddPhoto"
              component={AddPhotoScreen}
              options={{
                title: 'Ajouter des photos',
                headerShown: false,
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});

// Optionnel: Ajouter un écran de reset password si besoin
// import ResetPasswordScreen from './screens/ResetPasswordScreen';