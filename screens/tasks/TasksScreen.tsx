import React, { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

type RootStackParamList = {
  Tasks: undefined;
  AddTask: undefined;
  EditTask: { taskId: string };
  Home: undefined;
};

type TasksScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Tasks'>;

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  created_at: string;
}

export default function TasksScreen() {
  const navigation = useNavigation<TasksScreenNavigationProp>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  // Charger les tâches
  const loadTasks = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('due_date', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erreur Supabase:', error);
        throw error;
      }

      setTasks(data || []);
    } catch (error: any) {
      console.error('Erreur chargement tâches:', error);
      Alert.alert('Erreur', 'Impossible de charger les tâches');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ====================== CORRECTION ICI ======================
  useEffect(() => {
    // Charger les tâches initiales
    loadTasks();

    // Configurer l'abonnement temps réel
    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'tasks'
        },
        (payload) => {
          console.log('Changement temps réel détecté:', payload.eventType);
          // Recharger les tâches
          loadTasks();
        }
      )
      .subscribe((status: any) => {
        console.log('Statut abonnement:', status);
      });

    // Nettoyer l'abonnement à la destruction du composant
    return () => {
      console.log('Nettoyage abonnement tâches');
      supabase.removeChannel(channel);
    };
  }, []); // ← Tableau de dépendances vide = exécuter une fois
  // ====================== FIN DE LA CORRECTION ======================

  // Filtrer les tâches
  const filteredTasks = tasks.filter(task => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  // Toggle complétion
  const toggleTask = async (taskId: string, completed: boolean) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ 
          completed: !completed, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', taskId);

      if (error) {
        console.error('Erreur toggle:', error);
        throw error;
      }

      // Mise à jour locale immédiate
      setTasks(prev => prev.map(task => 
        task.id === taskId ? { ...task, completed: !completed } : task
      ));

    } catch (error: any) {
      console.error('Erreur toggle tâche:', error);
      Alert.alert('Erreur', 'Impossible de modifier la tâche');
    }
  };

  // Supprimer une tâche
  const deleteTask = async (taskId: string, taskTitle: string) => {
    Alert.alert(
      'Supprimer la tâche',
      `Supprimer "${taskTitle}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('tasks')
                .delete()
                .eq('id', taskId);

              if (error) throw error;

              // Mise à jour locale
              setTasks(prev => prev.filter(task => task.id !== taskId));
              Alert.alert('Succès', 'Tâche supprimée');
            } catch (error: any) {
              Alert.alert('Erreur', 'Impossible de supprimer la tâche');
            }
          }
        }
      ]
    );
  };

  // Rendu d'une tâche
  const renderTask = ({ item }: { item: Task }) => (
    <TouchableOpacity
      style={[styles.taskCard, item.completed && styles.taskCompleted]}
      onPress={() => navigation.navigate('EditTask', { taskId: item.id })}
    >
      <TouchableOpacity
        style={[styles.checkbox, item.completed && styles.checkboxCompleted]}
        onPress={() => toggleTask(item.id, item.completed)}
      >
        {item.completed && <Ionicons name="checkmark" size={16} color="white" />}
      </TouchableOpacity>
      
      <View style={styles.taskContent}>
        <Text style={[styles.taskTitle, item.completed && styles.taskTitleCompleted]}>
          {item.title}
        </Text>
        
        {item.description ? (
          <Text style={styles.taskDescription} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        
        <View style={styles.taskMeta}>
          {item.due_date && (
            <View style={styles.dueDate}>
              <Ionicons name="calendar" size={12} color="#666" />
              <Text style={styles.dueDateText}>
                {new Date(item.due_date).toLocaleDateString('fr-FR')}
              </Text>
            </View>
          )}
          
          <View style={[
            styles.priorityBadge,
            { backgroundColor: 
              item.priority === 'high' ? '#FF3B30' : 
              item.priority === 'medium' ? '#FF9500' : '#34C759'
            }
          ]}>
            <Text style={styles.priorityText}>
              {item.priority === 'high' ? 'Haute' : 
               item.priority === 'medium' ? 'Moyenne' : 'Basse'}
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => deleteTask(item.id, item.title)}
      >
        <Ionicons name="trash-outline" size={18} color="#FF3B30" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadTasks();
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement des tâches...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Tâches</Text>
        <Text style={styles.taskCount}>
          {filteredTasks.length} {filteredTasks.length === 1 ? 'tâche' : 'tâches'}
        </Text>
      </View>

      {/* Filtres */}
      <View style={styles.filterContainer}>
        {(['all', 'active', 'completed'] as const).map((filterType) => (
          <TouchableOpacity
            key={filterType}
            style={[styles.filterButton, filter === filterType && styles.filterButtonActive]}
            onPress={() => setFilter(filterType)}
          >
            <Text style={[styles.filterText, filter === filterType && styles.filterTextActive]}>
              {filterType === 'all' ? 'Toutes' : 
               filterType === 'active' ? 'Actives' : 'Terminées'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Liste des tâches */}
      <FlatList
        data={filteredTasks}
        renderItem={renderTask}
        keyExtractor={(item: Task) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done" size={60} color="#ccc" />
            <Text style={styles.emptyText}>
              {filter === 'completed' ? 'Aucune tâche terminée' :
               filter === 'active' ? 'Toutes les tâches sont terminées !' :
               'Aucune tâche pour le moment'}
            </Text>
            <Text style={styles.emptySubtext}>
              Appuyez sur le bouton + pour créer votre première tâche
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Bouton ajouter */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddTask')}
      >
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>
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
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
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
  taskCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 10,
    marginBottom: 10,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
    marginHorizontal: 5,
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  filterTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  taskCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 15,
    marginHorizontal: 10,
    marginVertical: 5,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  taskCompleted: {
    opacity: 0.7,
    backgroundColor: '#f9f9f9',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    marginRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCompleted: {
    backgroundColor: '#34C759',
    borderColor: '#34C759',
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  taskDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 18,
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dueDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dueDateText: {
    fontSize: 12,
    color: '#666',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  priorityText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    textAlign: 'center',
    marginTop: 5,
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
});