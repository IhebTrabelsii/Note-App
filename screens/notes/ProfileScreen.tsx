import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// Types
type RootStackParamList = {
  Profile: undefined;
  Login: undefined;
  Home: undefined;
};

type ProfileScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

interface User {
  id: string;
  email: string;
  created_at: string;
}

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    getProfile();
  }, []);

  const getProfile = async () => {
    try {
      setLoading(true);
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        throw error;
      }
      
      if (!user) {
        Alert.alert('Erreur', 'Utilisateur non trouvé');
        navigation.navigate('Login');
        return;
      }

      setUser({
        id: user.id,
        email: user.email || 'Email non disponible',
        created_at: user.created_at
      });
      
    } catch (error: any) {
      console.error('Erreur lors du chargement du profil:', error);
      Alert.alert('Erreur', error.message || 'Impossible de charger le profil');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updateAvatar = async () => {
    Alert.alert(
      'Fonctionnalité en cours',
      'La modification de la photo de profil sera disponible bientôt.',
      [{ text: 'OK' }]
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Se déconnecter', 
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const { error } = await supabase.auth.signOut();
              
              if (error) {
                throw error;
              }
              
              console.log('Déconnexion réussie');
              
            } catch (error: any) {
              console.error('Erreur de déconnexion:', error);
              Alert.alert('Erreur', error.message || 'Impossible de se déconnecter');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleRefresh = () => {
    setRefreshing(true);
    getProfile();
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement du profil...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Profil non disponible</Text>
        <TouchableOpacity 
          style={styles.loginButton}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginButtonText}>Se connecter</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#007AFF']}
        />
      }
    >
      {/* En-tête avec avatar */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={updateAvatar}
          style={styles.avatarContainer}
        >
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>
              {user.email.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.changePhotoText}>Photo de profil</Text>
        </TouchableOpacity>
        
        <Text style={styles.userName}>
          {user.email.split('@')[0]}
        </Text>
        <Text style={styles.userEmail}>{user.email}</Text>
      </View>

      {/* Section informations */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Informations du compte</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user.email}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>ID Utilisateur</Text>
          <Text style={styles.smallValue} numberOfLines={1} ellipsizeMode="middle">
            {user.id.substring(0, 8)}...{user.id.substring(user.id.length - 8)}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Membre depuis</Text>
          <Text style={styles.value}>
            {new Date(user.created_at).toLocaleDateString('fr-FR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Text>
        </View>
      </View>

      {/* Bouton de déconnexion */}
      <View style={styles.actionsSection}>
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.logoutText}>Se déconnecter</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Note sur la sécurité */}
      <View style={styles.securityNote}>
        <Text style={styles.securityTitle}>🔒 Sécurité</Text>
        <Text style={styles.securityText}>
          Vos données sont sécurisées avec Supabase et cryptées.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  avatarContainer: {
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  avatarText: {
    color: 'white',
    fontSize: 48,
    fontWeight: 'bold',
  },
  changePhotoText: {
    marginTop: 10,
    color: '#007AFF',
    fontSize: 14,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 15,
    color: '#333',
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  infoSection: {
    backgroundColor: 'white',
    marginTop: 10,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  infoRow: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  value: {
    fontSize: 16,
    color: '#333',
  },
  smallValue: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
  },
  actionsSection: {
    marginTop: 10,
    paddingHorizontal: 20,
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  securityNote: {
    backgroundColor: '#E8F4FF',
    margin: 20,
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#007AFF',
  },
  securityText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});