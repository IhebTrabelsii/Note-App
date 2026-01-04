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
  Modal,
  Image
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

// Types
type RootStackParamList = {
  AddNote: undefined;
  Home: undefined;
};

type AddNoteScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AddNote'>;

export default function AddNoteScreen() {
  const navigation = useNavigation<AddNoteScreenNavigationProp>();
  const [titre, setTitre] = useState('');
  const [contenu, setContenu] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedColor, setSelectedColor] = useState('#FFFFFF');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [characterCount, setCharacterCount] = useState(0);

  // Couleurs disponibles pour les notes
  const colors = [
    '#FFFFFF', // Blanc
    '#FFE4E1', // Rose clair
    '#E6F7FF', // Bleu clair
    '#F0FFF0', // Vert clair
    '#FFF8E1', // Jaune clair
    '#F5F5F5', // Gris clair
    '#FFECB3', // Orange clair
  ];

  // Gestion du compte de caractères
  const handleContenuChange = (text: string) => {
    setContenu(text);
    setCharacterCount(text.length);
  };

  // Validation du formulaire
  const validateForm = () => {
    if (!titre.trim()) {
      Alert.alert('Erreur', 'Le titre est requis');
      return false;
    }

    if (titre.length > 200) {
      Alert.alert('Erreur', 'Le titre ne peut pas dépasser 200 caractères');
      return false;
    }

    if (contenu.length > 5000) {
      Alert.alert('Erreur', 'Le contenu ne peut pas dépasser 5000 caractères');
      return false;
    }

    return true;
  };

  // Ajouter une note
const ajouterNote = async () => {
  try {
    // 1. Récupérer l'utilisateur connecté
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      Alert.alert('Erreur', 'Vous devez être connecté');
      return;
    }

    console.log('👤 User ID pour la note:', user.id);

    // 2. Créer la note avec TOUTES les propriétés
    const { data, error } = await supabase
      .from('notes')
      .insert({
        titre: titre.trim(),
        contenu: contenu.trim(),
        user_id: user.id, // ⚠️ IMPORTANT !
        color: selectedColor,
        priority: priority,
        created_at: new Date().toISOString(), // Optionnel (auto par défaut)
        updated_at: new Date().toISOString()  // Optionnel (auto par défaut)
      })
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur insertion:', error);
      throw error;
    }

    console.log('✅ Note créée complète:', data);
    
  } catch (error) {
    console.error('Erreur:', error);
  }
};
  // Réinitialiser le formulaire
  const resetForm = () => {
    setTitre('');
    setContenu('');
    setSelectedColor('#FFFFFF');
    setPriority('medium');
    setCharacterCount(0);
  };

  // Annuler et retourner
  const handleCancel = () => {
    if (titre.trim() || contenu.trim()) {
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

  // Raccourcis de texte prédéfinis
  const insertTemplate = (template: string) => {
    const templates = {
      liste: '- [ ] Tâche 1\n- [ ] Tâche 2\n- [ ] Tâche 3',
      code: '```\n// Votre code ici\n```',
      citation: '> Citation importante...',
      titre: '# Titre principal\n## Sous-titre\n### Sous-sous-titre',
    };
    
    setContenu(prev => prev + '\n' + templates[template as keyof typeof templates]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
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

          <Text style={styles.title}>Nouvelle Note</Text>

          <TouchableOpacity
            style={[
              styles.saveButton,
              (loading || !titre.trim()) && styles.saveButtonDisabled
            ]}
            onPress={ajouterNote}
            disabled={loading || !titre.trim()}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="white" />
                <Text style={styles.saveText}>Enregistrer</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Formulaire */}
        <View style={[styles.formContainer, { backgroundColor: selectedColor }]}>
          
          {/* Titre */}
          <TextInput
            style={styles.titleInput}
            placeholder="Donnez un titre à votre note"
            placeholderTextColor="#999"
            value={titre}
            onChangeText={setTitre}
            maxLength={200}
            autoFocus
            editable={!loading}
            multiline
          />
          <Text style={styles.charCount}>
            {titre.length}/200 caractères
          </Text>

          {/* Options de formatage */}
          <View style={styles.formattingBar}>
            <TouchableOpacity 
              style={styles.formatButton}
              onPress={() => setShowColorPicker(true)}
            >
              <Ionicons name="color-palette" size={20} color="#666" />
            </TouchableOpacity>

            <View style={styles.priorityContainer}>
              <Text style={styles.priorityLabel}>Priorité :</Text>
              {(['low', 'medium', 'high'] as const).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.priorityButton,
                    priority === level && styles.priorityButtonSelected,
                    { 
                      backgroundColor: 
                        level === 'high' ? '#FF3B30' : 
                        level === 'medium' ? '#FF9500' : 
                        '#34C759' 
                    }
                  ]}
                  onPress={() => setPriority(level)}
                >
                  <Text style={styles.priorityButtonText}>
                    {level === 'high' ? 'Haute' : level === 'medium' ? 'Moyenne' : 'Basse'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Raccourcis de templates */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.templatesContainer}
          >
            <Text style={styles.templatesLabel}>Modèles :</Text>
            {Object.keys({
              liste: '📝 Liste',
              code: '💻 Code',
              citation: '💬 Citation',
              titre: '📑 Titres'
            }).map((key) => (
              <TouchableOpacity
                key={key}
                style={styles.templateButton}
                onPress={() => insertTemplate(key)}
              >
                <Text style={styles.templateButtonText}>
                  {{
                    liste: '📝 Liste',
                    code: '💻 Code',
                    citation: '💬 Citation',
                    titre: '📑 Titres'
                  }[key]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Contenu */}
          <TextInput
            style={styles.contentInput}
            placeholder="Écrivez votre note ici..."
            placeholderTextColor="#999"
            value={contenu}
            onChangeText={handleContenuChange}
            multiline
            textAlignVertical="top"
            editable={!loading}
            maxLength={5000}
          />

          {/* Compteur de caractères */}
          <View style={styles.counterContainer}>
            <Text style={styles.counterText}>
              {characterCount}/5000 caractères
            </Text>
            <View style={[
              styles.progressBar,
              { width: `${Math.min((characterCount / 5000) * 100, 100)}%` }
            ]} />
          </View>

          {/* Conseils */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>💡 Conseils :</Text>
            <Text style={styles.tip}>• Utilisez des titres clairs</Text>
            <Text style={styles.tip}>• Ajoutez des détails importants</Text>
            <Text style={styles.tip}>• Organisez avec des listes</Text>
            <Text style={styles.tip}>• Choisissez une couleur pour catégoriser</Text>
          </View>
        </View>

        {/* Exemples de notes */}
        <View style={styles.examplesContainer}>
          <Text style={styles.examplesTitle}>Exemples de notes :</Text>
          
          <View style={styles.exampleNote}>
            <Text style={styles.exampleTitle}>🛒 Liste de courses</Text>
            <Text style={styles.exampleContent}>
              - Lait{"\n"}
              - Œufs{"\n"}
              - Pain{"\n"}
              - Fruits
            </Text>
          </View>

          <View style={styles.exampleNote}>
            <Text style={styles.exampleTitle}>💡 Idées de projet</Text>
            <Text style={styles.exampleContent}>
              • Application de prise de notes{"\n"}
              • Système de gestion des tâches{"\n"}
              • Portfolio en ligne
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal de sélection de couleur */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showColorPicker}
        onRequestClose={() => setShowColorPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choisir une couleur</Text>
            
            <View style={styles.colorsGrid}>
              {colors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorOptionSelected,
                    color === '#FFFFFF' && { borderWidth: 1, borderColor: '#ddd' }
                  ]}
                  onPress={() => {
                    setSelectedColor(color);
                    setShowColorPicker(false);
                  }}
                >
                  {selectedColor === color && (
                    <Ionicons name="checkmark" size={24} color="#333" />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowColorPicker(false)}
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
    margin: 15,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 400,
  },
  titleInput: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
    minHeight: 40,
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginBottom: 15,
  },
  formattingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  formatButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  priorityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priorityLabel: {
    fontSize: 14,
    color: '#666',
  },
  priorityButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  priorityButtonSelected: {
    opacity: 0.8,
    transform: [{ scale: 1.05 }],
  },
  priorityButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  templatesContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  templatesLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 10,
    alignSelf: 'center',
  },
  templateButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  templateButtonText: {
    fontSize: 12,
    color: '#333',
  },
  contentInput: {
    fontSize: 16,
    lineHeight: 24,
    minHeight: 200,
    color: '#333',
    marginBottom: 10,
  },
  counterContainer: {
    marginBottom: 20,
  },
  counterText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  progressBar: {
    height: 3,
    backgroundColor: '#007AFF',
    borderRadius: 1.5,
  },
  tipsContainer: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#007AFF',
  },
  tip: {
    fontSize: 12,
    color: '#333',
    marginBottom: 4,
  },
  examplesContainer: {
    paddingHorizontal: 15,
    marginTop: 20,
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  exampleNote: {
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
    marginBottom: 8,
    color: '#333',
  },
  exampleContent: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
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
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  colorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 15,
    marginBottom: 25,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  colorOptionSelected: {
    transform: [{ scale: 1.1 }],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  modalCloseButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
});