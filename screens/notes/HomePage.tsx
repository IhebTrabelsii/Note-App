import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Button,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
  Home: undefined;
  AddNote: undefined;
  Login: undefined;
  Signup: undefined;
};

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface Note {
  id: string;
  titre: string;
  contenu: string;
  created_at: string;
  updated_at: string;
  user_id: string;
}
  
export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTitre, setEditTitre] = useState('');
  const [editContenu, setEditContenu] = useState('');

  // ====================== DEBUG ======================
  useEffect(() => {
    console.log('HomeScreen monté');
    console.log('Nombre de notes dans state:', notes.length);
  }, [notes]);

  // ====================== 1. loadNotes() CORRIGÉ ======================
  const loadNotes = async () => {
    console.log('⏳ Début de loadNotes...');
    
    try {
      setLoading(true);
      
      // Vérifier l'utilisateur
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        console.error('❌ Erreur utilisateur:', userError.message);
        Alert.alert('Erreur', 'Problème d\'authentification');
        return;
      }
      
      if (!user) {
        console.log('⚠️ Utilisateur non connecté');
        setNotes([]);
        return;
      }
      
      console.log('✅ Utilisateur connecté:', user.email);
      console.log('🆔 User ID:', user.id);

      // Récupérer les notes
      console.log('📝 Requête Supabase en cours...');
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Erreur Supabase:', error);
        console.error('Code erreur:', error.code);
        console.error('Détails:', error.details);
        console.error('Message:', error.message);
        throw error;
      }

      console.log(`✅ ${data?.length || 0} notes chargées`);
      console.log('📋 Données reçues:', data);
      
      setNotes(data || []);
      
    } catch (error: any) {
      console.error('❌ Erreur loadNotes:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Impossible de charger les notes'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
      console.log('🏁 Fin de loadNotes');
    }
  };

  // ====================== 2. Abonnement temps réel CORRIGÉ ======================
  const setupRealtimeSubscription = () => {
    console.log('🔔 Configuration abonnement temps réel...');
    
    const channel = supabase
      .channel('notes-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notes'
        },
        (payload) => {
          console.log('🔄 Changement temps réel détecté:');
          console.log('Type:', payload.eventType);
          console.log('Nouveau:', payload.new);
          console.log('Ancien:', payload.old);
          
          switch (payload.eventType) {
            case 'INSERT':
              console.log('➕ Nouvelle note insérée');
              setNotes((current) => [payload.new as Note, ...current]);
              break;
              
            case 'UPDATE':
              console.log('✏️ Note mise à jour');
              setNotes((current) =>
                current.map((note) =>
                  note.id === payload.new.id ? { ...note, ...payload.new } : note
                )
              );
              break;
              
            case 'DELETE':
              console.log('🗑️ Note supprimée');
              setNotes((current) =>
                current.filter((note) => note.id !== payload.old.id)
              );
              break;
          }
          
          console.log('📊 Notes après mise à jour:', notes.length);
        }
      )
      .subscribe((status: string) => {
        console.log('📡 Statut abonnement:', status);
      });

    return channel;
  };

  // ====================== useEffect Principal CORRIGÉ ======================
  useEffect(() => {
    console.log('🎬 useEffect exécuté');
    
    loadNotes();

    const channel = setupRealtimeSubscription();

    return () => {
      console.log('🧹 Nettoyage abonnement');
      supabase.removeChannel(channel);
    };
  }, []);

  // ====================== 3. deleteNote() ======================
// Dans HomeScreen.tsx, remplacez la fonction deleteNote par :

const deleteNote = async (id: string, titre: string) => {
  console.log('🗑️ Tentative de suppression note:', { id, titre });
  
  try {
    // 1. Vérifier l'utilisateur
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.error('❌ Erreur auth:', userError);
      Alert.alert('Erreur', 'Problème d\'authentification');
      return;
    }
    
    if (!user) {
      console.error('❌ Utilisateur non connecté');
      Alert.alert('Erreur', 'Vous devez être connecté');
      return;
    }
    
    console.log('👤 Utilisateur:', user.id);
    
    // 2. Demander confirmation
    Alert.alert(
      'Supprimer la note',
      `Êtes-vous sûr de vouloir supprimer "${titre}" ?`,
      [
        { 
          text: 'Annuler', 
          style: 'cancel',
          onPress: () => console.log('❌ Suppression annulée')
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('✅ Confirmation reçue, suppression en cours...');
              
              // 3. Tester d'abord si on peut voir la note
              const { data: testData, error: testError } = await supabase
                .from('notes')
                .select('id, user_id')
                .eq('id', id)
                .single();
              
              if (testError) {
                console.error('❌ Erreur test lecture:', testError);
                throw new Error('Note non trouvée ou permission refusée');
              }
              
              console.log('📝 Note trouvée:', testData);
              console.log('🔍 Vérification user_id:', {
                noteUserId: testData.user_id,
                currentUserId: user.id,
                match: testData.user_id === user.id
              });
              
              // 4. Supprimer la note
              const { error } = await supabase
                .from('notes')
                .delete()
                .eq('id', id);
              
              if (error) {
                console.error('❌ Erreur Supabase DELETE:', error);
                console.error('Code:', error.code);
                console.error('Message:', error.message);
                console.error('Details:', error.details);
                console.error('Hint:', error.hint);
                
                // Gestion spécifique des erreurs
                if (error.code === '42501') {
                  throw new Error('Permission refusée. Vérifiez les politiques RLS.');
                } else if (error.code === '23503') {
                  throw new Error('Contrainte de clé étrangère violée');
                } else {
                  throw error;
                }
              }
              
              console.log('✅ Suppression réussie');
              
              // 5. Mise à jour locale (optionnel car temps réel gère)
              // setNotes(prev => prev.filter(note => note.id !== id));
              
              Alert.alert('Succès', 'Note supprimée avec succès');
              
            } catch (deleteError: any) {
              console.error('❌ Erreur lors de la suppression:', deleteError);
              Alert.alert(
                'Erreur',
                deleteError.message || 'Impossible de supprimer la note'
              );
            }
          }
        }
      ]
    );
    
  } catch (error: any) {
    console.error('❌ Erreur générale deleteNote:', error);
    Alert.alert('Erreur', 'Une erreur est survenue');
  }
};
  // ====================== 4. updateNote() ======================
  const updateNote = async () => {
    if (!editingNote) return;

    try {
      if (!editTitre.trim()) {
        Alert.alert('Erreur', 'Le titre est requis');
        return;
      }

      console.log('✏️ Mise à jour note:', editingNote.id);
      
      const { error } = await supabase
        .from('notes')
        .update({
          titre: editTitre,
          contenu: editContenu,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingNote.id);

      if (error) {
        console.error('❌ Erreur mise à jour:', error);
        throw error;
      }

      setEditModalVisible(false);
      setEditingNote(null);
      
      Alert.alert('Succès', 'Note modifiée');
      
    } catch (error: any) {
      console.error('Erreur modification:', error);
      Alert.alert('Erreur', 'Impossible de modifier la note');
    }
  };

  // ====================== Rendu ======================
const renderNote = ({ item }: { item: any }) => {
  // Vérifier que la note a toutes les propriétés nécessaires
  if (!item.id) {
    console.warn('⚠️ Note sans ID:', item);
    return null;
  }

  return (
    <View style={styles.noteCard}>
      <Text style={styles.noteTitle}>
        {item.titre || 'Sans titre'}
      </Text>
      <Text style={styles.noteContent} numberOfLines={3}>
        {item.contenu || 'Pas de contenu'}
      </Text>
      
      {/* Afficher la date seulement si elle existe */}
      {item.created_at && (
        <Text style={styles.noteDate}>
          {new Date(item.created_at).toLocaleDateString('fr-FR')}
        </Text>
      )}
      
      {/* Afficher user_id pour debug */}
      {__DEV__ && item.user_id && (
        <Text style={styles.debugText}>
          User: {item.user_id.substring(0, 8)}...
        </Text>
      )}
      
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.editButton]}
          onPress={() => {
            setEditingNote(item);
            setEditTitre(item.titre || '');
            setEditContenu(item.contenu || '');
            setEditModalVisible(true);
          }}
        >
          <Text style={styles.buttonText}>Modifier</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.deleteButton]}
          onPress={() => deleteNote(item.id, item.titre || 'Note sans titre')}
        >
          <Text style={styles.buttonText}>Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

  const handleRefresh = () => {
    console.log('🔄 Refresh manuel');
    setRefreshing(true);
    loadNotes();
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement des notes...</Text>
        <Text style={styles.debugText}>
          Vérification de la connexion à Supabase
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Notes</Text>
        <Text style={styles.noteCount}>
          {notes.length} {notes.length === 1 ? 'note' : 'notes'}
        </Text>
      </View>

      <FlatList
        data={notes}
        renderItem={renderNote}
        keyExtractor={(item: Note) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
          />
        }
        ListEmptyComponent={
          <View style={[styles.container, styles.centered]}>
            <Text style={styles.emptyText}>Aucune note trouvée</Text>
            <Text style={styles.emptySubtext}>
              Créez votre première note !
            </Text>
            <TouchableOpacity
              style={styles.debugButton}
              onPress={() => {
                console.log('🔍 Debug infos:');
                console.log('Notes state:', notes);
                loadNotes();
              }}
            >
              <Text style={styles.debugButtonText}>Debug</Text>
            </TouchableOpacity>
          </View>
        }
      />
      
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddNote')}
      >
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>

      {/* Modal de modification */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Modifier la note</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Titre"
              value={editTitre}
              onChangeText={setEditTitre}
              maxLength={100}
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Contenu"
              value={editContenu}
              onChangeText={setEditContenu}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            
            <View style={styles.modalButtons}>
              <Button
                title="Annuler"
                onPress={() => setEditModalVisible(false)}
                color="#999"
              />
              <Button
                title="Enregistrer"
                onPress={updateNote}
                disabled={!editTitre.trim()}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  noteCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  debugText: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    fontStyle: 'italic',
  },
  listContent: {
    paddingVertical: 10,
    flexGrow: 1,
  },
  noteCard: {
    backgroundColor: 'white',
    padding: 15,
    marginHorizontal: 10,
    marginVertical: 5,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  noteContent: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    lineHeight: 20,
  },
  noteDate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 10,
    fontStyle: 'italic',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  button: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
    minWidth: 80,
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#007AFF',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  addButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#007AFF',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  addButtonText: {
    color: 'white',
    fontSize: 30,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  debugButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
    marginTop: 20,
  },
  debugButtonText: {
    color: '#666',
    fontSize: 14,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    minHeight: 150,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
});