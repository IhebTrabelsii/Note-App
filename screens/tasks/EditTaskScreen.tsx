import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
  Modal,
  Pressable
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

// Types
type RootStackParamList = {
  EditTask: { taskId: string };
  Tasks: undefined;
  Home: undefined;
};

type EditTaskScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'EditTask'>;
type EditTaskScreenRouteProp = RouteProp<RootStackParamList, 'EditTask'>;

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
  user_id: string;
}

export default function EditTaskScreen() {
  const navigation = useNavigation<EditTaskScreenNavigationProp>();
  const route = useRoute<EditTaskScreenRouteProp>();
  const { taskId } = route.params;

  // États du formulaire
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  
  // États UI
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Charger la tâche
  useEffect(() => {
    loadTask();
  }, [taskId]);

  const loadTask = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single();

      if (error) {
        console.error('Erreur Supabase:', error);
        throw new Error('Tâche non trouvée');
      }

      if (data) {
        setTitle(data.title || '');
        setDescription(data.description || '');
        setCompleted(data.completed || false);
        setPriority(data.priority || 'medium');
        
        if (data.due_date) {
          setDueDate(new Date(data.due_date));
        }
      }

    } catch (error: any) {
      console.error('Erreur chargement tâche:', error);
      Alert.alert('Erreur', error.message || 'Impossible de charger la tâche');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  // Validation
  const validateForm = () => {
    if (!title.trim()) {
      Alert.alert('Erreur', 'Le titre est requis');
      return false;
    }

    if (title.length > 200) {
      Alert.alert('Erreur', 'Le titre ne peut pas dépasser 200 caractères');
      return false;
    }

    if (description.length > 5000) {
      Alert.alert('Erreur', 'La description ne peut pas dépasser 5000 caractères');
      return false;
    }

    return true;
  };

  // Sauvegarder les modifications
  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);

    try {
      const updates = {
        title: title.trim(),
        description: description.trim(),
        completed,
        priority,
        due_date: dueDate ? dueDate.toISOString().split('T')[0] : null,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId);

      if (error) {
        console.error('Erreur Supabase:', error);
        
        if (error.code === '42501') {
          throw new Error('Permission refusée. Vérifiez les politiques RLS.');
        }
        throw error;
      }

      Alert.alert(
        'Succès',
        'Tâche mise à jour',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );

    } catch (error: any) {
      console.error('Erreur mise à jour:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Impossible de mettre à jour la tâche'
      );
    } finally {
      setSaving(false);
    }
  };

  // Supprimer la tâche
  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    setSaving(true);

    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) {
        console.error('Erreur Supabase:', error);
        throw error;
      }

      Alert.alert(
        'Supprimée',
        'Tâche supprimée avec succès',
        [{ text: 'OK', onPress: () => navigation.navigate('Tasks') }]
      );

    } catch (error: any) {
      console.error('Erreur suppression:', error);
      Alert.alert('Erreur', 'Impossible de supprimer la tâche');
    } finally {
      setSaving(false);
    }
  };

  // Sélectionner la date
  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDueDate(selectedDate);
    }
  };

  // Formater la date pour l'affichage
  const formatDate = (date: Date | null) => {
    if (!date) return 'Aucune date';
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Priorité avec couleurs
  const getPriorityColor = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return '#FF3B30';
      case 'medium': return '#FF9500';
      case 'low': return '#34C759';
      default: return '#8E8E93';
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement de la tâche...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* En-tête */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            disabled={saving}
          >
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Modifier la tâche</Text>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => setShowDeleteConfirm(true)}
            disabled={saving}
          >
            <Ionicons name="trash-outline" size={22} color="#FF3B30" />
          </TouchableOpacity>
        </View>

        {/* Formulaire */}
        <View style={styles.formContainer}>
          {/* Titre */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Titre *</Text>
            <TextInput
              style={styles.input}
              placeholder="Titre de la tâche"
              value={title}
              onChangeText={setTitle}
              maxLength={200}
              editable={!saving}
            />
            <Text style={styles.charCount}>{title.length}/200</Text>
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Détails de la tâche..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!saving}
              maxLength={5000}
            />
            <Text style={styles.charCount}>{description.length}/5000</Text>
          </View>

          {/* Statut */}
          <View style={styles.toggleGroup}>
            <View style={styles.toggleLabel}>
              <Ionicons 
                name={completed ? "checkmark-circle" : "checkmark-circle-outline"} 
                size={24} 
                color={completed ? "#34C759" : "#8E8E93"} 
              />
              <Text style={[styles.label, { marginLeft: 10 }]}>
                {completed ? 'Tâche terminée' : 'Tâche en cours'}
              </Text>
            </View>
            <Switch
              value={completed}
              onValueChange={setCompleted}
              disabled={saving}
              trackColor={{ false: '#767577', true: '#34C759' }}
              thumbColor={completed ? '#fff' : '#f4f3f4'}
            />
          </View>

          {/* Priorité */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Priorité</Text>
            <View style={styles.priorityContainer}>
              {(['low', 'medium', 'high'] as const).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.priorityOption,
                    { backgroundColor: getPriorityColor(level) },
                    priority === level && styles.priorityOptionSelected
                  ]}
                  onPress={() => setPriority(level)}
                  disabled={saving}
                >
                  <Text style={styles.priorityText}>
                    {level === 'high' ? 'Haute' : level === 'medium' ? 'Moyenne' : 'Basse'}
                  </Text>
                  {priority === level && (
                    <Ionicons name="checkmark" size={16} color="white" style={styles.priorityCheck} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date d'échéance */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date d'échéance</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
              disabled={saving}
            >
              <Ionicons name="calendar" size={20} color="#007AFF" />
              <Text style={styles.dateText}>
                {formatDate(dueDate)}
              </Text>
              {dueDate && (
                <TouchableOpacity
                  onPress={() => setDueDate(null)}
                  style={styles.clearDateButton}
                >
                  <Ionicons name="close-circle" size={20} color="#FF3B30" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          </View>

          {/* Bouton de sauvegarde */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving || !title.trim()}
          >
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color="white" />
                <Text style={styles.saveButtonText}>Enregistrer les modifications</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Info dernière modification */}
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>
              <Ionicons name="information-circle" size={16} color="#007AFF" /> Information
            </Text>
            <Text style={styles.infoText}>
              Cette tâche sera mise à jour en temps réel sur tous vos appareils.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* DatePicker Modal */}
      {showDatePicker && (
        <DateTimePicker
          value={dueDate || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Modal de confirmation suppression */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showDeleteConfirm}
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Ionicons name="warning" size={50} color="#FF9500" style={styles.modalIcon} />
            
            <Text style={styles.modalTitle}>Supprimer la tâche</Text>
            
            <Text style={styles.modalMessage}>
              Êtes-vous sûr de vouloir supprimer "{title}" ? Cette action est irréversible.
            </Text>

            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </Pressable>
              
              <Pressable
                style={[styles.modalButton, styles.deleteConfirmButton]}
                onPress={handleDelete}
              >
                <Text style={styles.deleteConfirmText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  deleteButton: {
    padding: 5,
  },
  formContainer: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 25,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 5,
  },
  toggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  toggleLabel: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    position: 'relative',
  },
  priorityOptionSelected: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  priorityText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  priorityCheck: {
    position: 'absolute',
    right: 10,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 10,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  clearDateButton: {
    padding: 2,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 10,
    marginTop: 10,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#E8F4FF',
    padding: 15,
    borderRadius: 8,
    marginTop: 25,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#007AFF',
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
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
    padding: 25,
    borderRadius: 15,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalIcon: {
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  modalMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 15,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteConfirmButton: {
    backgroundColor: '#FF3B30',
  },
  deleteConfirmText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});