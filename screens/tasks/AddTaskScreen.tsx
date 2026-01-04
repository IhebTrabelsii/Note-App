import React, { useState } from 'react';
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
  Modal
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

// Types
type RootStackParamList = {
  AddTask: undefined;
  Tasks: undefined;
  Home: undefined;
};

type AddTaskScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AddTask'>;

export default function AddTaskScreen() {
  const navigation = useNavigation<AddTaskScreenNavigationProp>();
  
  // États du formulaire
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  
  // États UI
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  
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

  // Créer la tâche
  const createTask = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      // Récupérer l'utilisateur connecté
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        throw new Error('Vous devez être connecté pour créer une tâche');
      }

      // Préparer les données
      const taskData = {
        title: title.trim(),
        description: description.trim(),
        completed,
        priority,
        due_date: dueDate ? dueDate.toISOString().split('T')[0] : null,
        user_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Insérer dans la base de données
      const { data, error } = await supabase
        .from('tasks')
        .insert(taskData)
        .select()
        .single();

      if (error) {
        console.error('Erreur Supabase:', error);
        
        if (error.code === '42501') {
          throw new Error('Permission refusée. Vérifiez les politiques RLS.');
        }
        throw error;
      }

      console.log('✅ Tâche créée:', data.id);

      // Succès
      Alert.alert(
        'Succès',
        'Tâche créée avec succès',
        [
          {
            text: 'OK',
            onPress: () => {
              resetForm();
              navigation.goBack();
            }
          }
        ]
      );

    } catch (error: any) {
      console.error('❌ Erreur création tâche:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Impossible de créer la tâche'
      );
    } finally {
      setLoading(false);
    }
  };

  // Réinitialiser le formulaire
  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCompleted(false);
    setPriority('medium');
    setDueDate(null);
  };

  // Annuler
  const handleCancel = () => {
    if (title.trim() || description.trim()) {
      Alert.alert(
        'Annuler',
        'Vous avez des modifications non enregistrées. Voulez-vous vraiment quitter ?',
        [
          { text: 'Continuer l\'édition', style: 'cancel' },
          {
            text: 'Quitter',
            style: 'destructive',
            onPress: () => {
              resetForm();
              navigation.goBack();
            }
          }
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  // Gérer la date
  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDueDate(selectedDate);
    }
  };

  // Formater la date
  const formatDate = (date: Date | null) => {
    if (!date) return 'Aucune date définie';
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Couleurs de priorité
  const getPriorityColor = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return '#FF3B30';
      case 'medium': return '#FF9500';
      case 'low': return '#34C759';
      default: return '#8E8E93';
    }
  };

  // Icônes de priorité
  const getPriorityIcon = (level: 'low' | 'medium' | 'high') => {
    switch (level) {
      case 'high': return 'alert-circle';
      case 'medium': return 'warning';
      case 'low': return 'checkmark-circle';
      default: return 'help-circle';
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* En-tête */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancel}
            disabled={loading}
          >
            <Ionicons name="close" size={24} color="#FF3B30" />
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Nouvelle Tâche</Text>

          <TouchableOpacity
            style={[
              styles.saveButton,
              (loading || !title.trim()) && styles.saveButtonDisabled
            ]}
            onPress={createTask}
            disabled={loading || !title.trim()}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="white" />
                <Text style={styles.saveText}>Créer</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Formulaire */}
        <View style={styles.formContainer}>
          {/* Titre */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Titre *</Text>
            <TextInput
              style={styles.input}
              placeholder="Que devez-vous faire ?"
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
              maxLength={200}
              autoFocus
              editable={!loading}
            />
            <Text style={styles.charCount}>{title.length}/200</Text>
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description (optionnel)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ajoutez des détails, des étapes, des notes..."
              placeholderTextColor="#999"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              editable={!loading}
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
                Marquer comme terminée
              </Text>
            </View>
            <Switch
              value={completed}
              onValueChange={setCompleted}
              disabled={loading}
              trackColor={{ false: '#767577', true: '#34C759' }}
              thumbColor={completed ? '#fff' : '#f4f3f4'}
            />
          </View>

          {/* Priorité */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Priorité</Text>
            <TouchableOpacity
              style={styles.prioritySelector}
              onPress={() => setShowPriorityModal(true)}
              disabled={loading}
            >
              <View style={styles.priorityInfo}>
                <Ionicons 
                  name={getPriorityIcon(priority)} 
                  size={20} 
                  color={getPriorityColor(priority)} 
                />
                <Text style={styles.priorityText}>
                  {priority === 'high' ? 'Haute priorité' : 
                   priority === 'medium' ? 'Priorité moyenne' : 'Basse priorité'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          {/* Date d'échéance */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date d'échéance (optionnel)</Text>
            <TouchableOpacity
              style={styles.dateSelector}
              onPress={() => setShowDatePicker(true)}
              disabled={loading}
            >
              <View style={styles.dateInfo}>
                <Ionicons 
                  name="calendar" 
                  size={20} 
                  color={dueDate ? "#007AFF" : "#8E8E93"} 
                />
                <Text style={[
                  styles.dateText,
                  dueDate && { color: '#333', fontWeight: '600' }
                ]}>
                  {formatDate(dueDate)}
                </Text>
              </View>
              {dueDate && (
                <TouchableOpacity
                  onPress={() => setDueDate(null)}
                  style={styles.clearDateButton}
                  disabled={loading}
                >
                  <Ionicons name="close-circle" size={20} color="#FF3B30" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          </View>

          {/* Bouton de création */}
          <TouchableOpacity
            style={[styles.createButton, (loading || !title.trim()) && styles.createButtonDisabled]}
            onPress={createTask}
            disabled={loading || !title.trim()}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="add-circle" size={20} color="white" />
                <Text style={styles.createButtonText}>
                  Créer la tâche
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Conseils */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>💡 Conseils pour des tâches efficaces :</Text>
            <Text style={styles.tip}>• Soyez spécifique dans le titre</Text>
            <Text style={styles.tip}>• Décomposez les grandes tâches en sous-tâches</Text>
            <Text style={styles.tip}>• Utilisez la date d'échéance pour les tâches importantes</Text>
            <Text style={styles.tip}>• Priorisez vos tâches pour mieux organiser votre journée</Text>
          </View>
        </View>

        {/* Exemples de tâches */}
        <View style={styles.examplesContainer}>
          <Text style={styles.examplesTitle}>Exemples :</Text>
          
          <TouchableOpacity
            style={styles.exampleCard}
            onPress={() => {
              setTitle('Faire les courses');
              setDescription('- Lait\n- Œufs\n- Pain\n- Fruits');
              setPriority('medium');
            }}
            disabled={loading}
          >
            <Text style={styles.exampleTitle}>🛒 Faire les courses</Text>
            <Text style={styles.exampleDescription}>Liste hebdomadaire</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exampleCard}
            onPress={() => {
              setTitle('Rappeler le médecin');
              setDescription('Prendre rendez-vous pour contrôle annuel');
              setPriority('high');
              setDueDate(new Date(Date.now() + 86400000)); // Demain
            }}
            disabled={loading}
          >
            <Text style={styles.exampleTitle}>📞 Rappeler le médecin</Text>
            <Text style={styles.exampleDescription}>Urgent - à faire cette semaine</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exampleCard}
            onPress={() => {
              setTitle('Lire un livre');
              setDescription('Terminer le chapitre 5 de "Clean Code"');
              setPriority('low');
            }}
            disabled={loading}
          >
            <Text style={styles.exampleTitle}>📚 Lire un livre</Text>
            <Text style={styles.exampleDescription}>Développement personnel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* DatePicker */}
      {showDatePicker && (
        <DateTimePicker
          value={dueDate || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Modal de sélection de priorité */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showPriorityModal}
        onRequestClose={() => setShowPriorityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choisir la priorité</Text>
            
            {(['low', 'medium', 'high'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.priorityOption,
                  priority === level && styles.priorityOptionSelected,
                  { borderLeftColor: getPriorityColor(level) }
                ]}
                onPress={() => {
                  setPriority(level);
                  setShowPriorityModal(false);
                }}
              >
                <View style={styles.priorityOptionContent}>
                  <Ionicons 
                    name={getPriorityIcon(level)} 
                    size={24} 
                    color={getPriorityColor(level)} 
                  />
                  <View style={styles.priorityOptionText}>
                    <Text style={styles.priorityOptionTitle}>
                      {level === 'high' ? 'Haute priorité' : 
                       level === 'medium' ? 'Priorité moyenne' : 'Basse priorité'}
                    </Text>
                    <Text style={styles.priorityOptionDescription}>
                      {level === 'high' ? 'À faire en premier - très important' : 
                       level === 'medium' ? 'Important mais pas urgent' : 
                       'Peut attendre - peu important'}
                    </Text>
                  </View>
                </View>
                {priority === level && (
                  <Ionicons name="checkmark" size={24} color="#007AFF" />
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowPriorityModal(false)}
            >
              <Text style={styles.modalCloseText}>Fermer</Text>
            </TouchableOpacity>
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
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
  },
  cancelText: {
    color: '#FF3B30',
    marginLeft: 5,
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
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
    minHeight: 120,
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
  prioritySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  priorityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priorityText: {
    fontSize: 16,
    color: '#333',
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  clearDateButton: {
    padding: 2,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#34C759',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 10,
    marginTop: 10,
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  tipsContainer: {
    backgroundColor: '#E8F4FF',
    padding: 15,
    borderRadius: 8,
    marginTop: 25,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#007AFF',
  },
  tip: {
    fontSize: 13,
    color: '#333',
    marginBottom: 4,
    lineHeight: 18,
  },
  examplesContainer: {
    paddingHorizontal: 20,
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  exampleCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  exampleTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  exampleDescription: {
    fontSize: 14,
    color: '#666',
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
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  priorityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  priorityOptionSelected: {
    backgroundColor: '#E8F4FF',
  },
  priorityOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    flex: 1,
  },
  priorityOptionText: {
    flex: 1,
  },
  priorityOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
    color: '#333',
  },
  priorityOptionDescription: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  modalCloseButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  modalCloseText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
});