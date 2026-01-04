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
  Image
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

type RootStackParamList = {
  AddPhoto: undefined;
  Gallery: undefined;
  Home: undefined;
};

type AddPhotoScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AddPhoto'>;

interface SelectedImage {
  uri: string;
  name: string;
  type: string;
  size: number;
}

export default function AddPhotoScreen() {
  const navigation = useNavigation<AddPhotoScreenNavigationProp>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const pickImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Veuillez autoriser l\'accès aux photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: 10,
      });

      if (!result.canceled && result.assets.length > 0) {
        const newImages = result.assets.map(asset => ({
          uri: asset.uri,
          name: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`,
          type: asset.type || 'image/jpeg',
          size: asset.fileSize || 0
        }));
        setSelectedImages(prev => [...prev, ...newImages]);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sélectionner des images');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Veuillez autoriser l\'accès à la caméra');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const newImage = {
          uri: result.assets[0].uri,
          name: `camera_${Date.now()}.jpg`,
          type: result.assets[0].type || 'image/jpeg',
          size: result.assets[0].fileSize || 0
        };
        setSelectedImages(prev => [...prev, newImage]);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de prendre une photo');
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const uploadPhotos = async () => {
    if (selectedImages.length === 0) {
      Alert.alert('Erreur', 'Veuillez sélectionner au moins une photo');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilisateur non connecté');

      const userId = user.id;
      const uploadFolder = `user_${userId}`;

      let successCount = 0;

      for (let i = 0; i < selectedImages.length; i++) {
        const image = selectedImages[i];
        
        try {
          // Lire l'image en base64
       const base64 = await FileSystem.readAsStringAsync(image.uri, {
  encoding: 'base64',
});

          // Créer un nom de fichier unique
          const fileName = `${uploadFolder}/${Date.now()}_${i}.jpg`;

          // Upload vers Supabase Storage
          const { error: uploadError } = await supabase.storage
            .from('photos')
            .upload(fileName, decode(base64), {
              contentType: 'image/jpeg',
              cacheControl: '3600',
            });

          if (uploadError) throw uploadError;

          // Enregistrer les métadonnées dans la base de données
          const { error: dbError } = await supabase
            .from('photos')
            .insert({
              title: title.trim() || `Photo ${i + 1}`,
              description: description.trim(),
              file_path: fileName,
              file_size: image.size,
              file_type: image.type,
              user_id: userId,
            });

          if (dbError) throw dbError;

          successCount++;
          
          // Mettre à jour la progression
          setUploadProgress(Math.round(((i + 1) / selectedImages.length) * 100));

        } catch (imageError) {
          console.error('Erreur avec une image:', imageError);
          // Continuer avec les autres images
        }
      }

      Alert.alert(
        'Succès',
        `${successCount}/${selectedImages.length} photos uploadées avec succès`,
        [{ text: 'OK', onPress: () => navigation.navigate('Gallery') }]
      );

    } catch (error: any) {
      Alert.alert('Erreur', error.message || 'Échec de l\'upload');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            disabled={uploading}
          >
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Ajouter des photos</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Formulaire */}
        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="Titre de l'album (optionnel)"
            value={title}
            onChangeText={setTitle}
            editable={!uploading}
          />

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Description (optionnel)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            editable={!uploading}
          />

          {/* Boutons de sélection */}
          <View style={styles.selectionButtons}>
            <TouchableOpacity
              style={[styles.selectionButton, styles.galleryButton]}
              onPress={pickImages}
              disabled={uploading}
            >
              <Ionicons name="images" size={24} color="#007AFF" />
              <Text style={styles.selectionButtonText}>Galerie</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.selectionButton, styles.cameraButton]}
              onPress={takePhoto}
              disabled={uploading}
            >
              <Ionicons name="camera" size={24} color="#007AFF" />
              <Text style={styles.selectionButtonText}>Caméra</Text>
            </TouchableOpacity>
          </View>

          {/* Photos sélectionnées */}
          {selectedImages.length > 0 && (
            <View style={styles.selectedContainer}>
              <Text style={styles.selectedTitle}>
                Photos sélectionnées ({selectedImages.length})
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.imagesPreview}>
                  {selectedImages.map((image, index) => (
                    <View key={index} style={styles.imageWrapper}>
                      <Image
                        source={{ uri: image.uri }}
                        style={styles.previewImage}
                      />
                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => removeImage(index)}
                        disabled={uploading}
                      >
                        <Ionicons name="close-circle" size={24} color="#FF3B30" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Barre de progression */}
          {uploading && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${uploadProgress}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {uploadProgress}% • Upload en cours...
              </Text>
            </View>
          )}

          {/* Bouton d'upload */}
          <TouchableOpacity
            style={[
              styles.uploadButton,
              (uploading || selectedImages.length === 0) && styles.uploadButtonDisabled
            ]}
            onPress={uploadPhotos}
            disabled={uploading || selectedImages.length === 0}
          >
            {uploading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="cloud-upload" size={20} color="white" />
                <Text style={styles.uploadButtonText}>
                  Uploader {selectedImages.length} photo(s)
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Conseils */}
          <View style={styles.tips}>
            <Text style={styles.tipsTitle}>💡 Conseils :</Text>
            <Text style={styles.tip}>• Sélectionnez plusieurs photos à la fois</Text>
            <Text style={styles.tip}>• Utilisez la caméra pour prendre des photos</Text>
            <Text style={styles.tip}>• Les photos sont stockées en sécurité</Text>
          </View>
        </View>
      </ScrollView>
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
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 34,
  },
  formContainer: {
    padding: 20,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  selectionButtons: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  selectionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#007AFF',
    gap: 10,
  },
  galleryButton: {
    borderColor: '#007AFF',
  },
  cameraButton: {
    borderColor: '#007AFF',
  },
  selectionButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedContainer: {
    marginBottom: 25,
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  imagesPreview: {
    flexDirection: 'row',
    gap: 10,
  },
  imageWrapper: {
    position: 'relative',
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 5,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 10,
    marginBottom: 20,
  },
  uploadButtonDisabled: {
    backgroundColor: '#ccc',
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  tips: {
    backgroundColor: '#E8F4FF',
    padding: 15,
    borderRadius: 8,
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
  },
});