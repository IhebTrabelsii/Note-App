import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

type RootStackParamList = {
  Gallery: undefined;
  AddPhoto: undefined;
  Home: undefined;
};

type GalleryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Gallery'>;

interface Photo {
  id: string;
  title: string;
  description: string;
  file_path: string;
  file_size: number;
  file_type: string;
  uploaded_at: string;
  user_id: string;
}

export default function GalleryScreen() {
  const navigation = useNavigation<GalleryScreenNavigationProp>();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [viewModalVisible, setViewModalVisible] = useState(false);

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('photos')
        .select('*')
        .order('uploaded_at', { ascending: false });

      if (error) throw error;
      setPhotos(data || []);
    } catch (error: any) {
      Alert.alert('Erreur', 'Impossible de charger les photos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getImageUrl = (filePath: string) => {
    const { data } = supabase.storage
      .from('photos')
      .getPublicUrl(filePath);
    return data.publicUrl;
  };

  const deletePhoto = async (photoId: string, filePath: string) => {
    Alert.alert(
      'Supprimer la photo',
      'Êtes-vous sûr ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              // Supprimer de la base de données
              await supabase.from('photos').delete().eq('id', photoId);
              
              // Supprimer du stockage
              await supabase.storage.from('photos').remove([filePath]);
              
              // Mettre à jour la liste
              setPhotos(prev => prev.filter(p => p.id !== photoId));
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer la photo');
            }
          }
        }
      ]
    );
  };

  const renderPhoto = ({ item }: { item: Photo }) => (
    <TouchableOpacity
      style={styles.photoCard}
      onPress={() => {
        setSelectedPhoto(item);
        setViewModalVisible(true);
      }}
      onLongPress={() => deletePhoto(item.id, item.file_path)}
    >
      <Image
        source={{ uri: getImageUrl(item.file_path) }}
        style={styles.photoImage}
        resizeMode="cover"
      />
      <View style={styles.photoInfo}>
        <Text style={styles.photoTitle} numberOfLines={1}>
          {item.title || 'Sans titre'}
        </Text>
        <Text style={styles.photoDate}>
          {new Date(item.uploaded_at).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text>Chargement de la galerie...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={photos}
        renderItem={renderPhoto}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={loadPhotos}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="images" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Aucune photo</Text>
            <Text style={styles.emptySubtext}>
              Appuyez sur + pour ajouter des photos
            </Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddPhoto')}
      >
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>

      {/* Modal de visualisation */}
      <Modal
        visible={viewModalVisible}
        transparent={true}
        onRequestClose={() => setViewModalVisible(false)}
      >
        {selectedPhoto && (
          <View style={styles.modalContainer}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setViewModalVisible(false)}
            >
              <Ionicons name="close" size={30} color="white" />
            </TouchableOpacity>
            <Image
              source={{ uri: getImageUrl(selectedPhoto.file_path) }}
              style={styles.fullImage}
              resizeMode="contain"
            />
            <View style={styles.modalInfo}>
              <Text style={styles.modalTitle}>
                {selectedPhoto.title || 'Sans titre'}
              </Text>
              <Text style={styles.modalDescription}>
                {selectedPhoto.description || 'Pas de description'}
              </Text>
              <Text style={styles.modalMeta}>
                {new Date(selectedPhoto.uploaded_at).toLocaleDateString()} • 
                {(selectedPhoto.file_size / 1024).toFixed(1)} KB
              </Text>
            </View>
          </View>
        )}
      </Modal>
    </View>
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
  listContent: {
    padding: 10,
  },
  photoCard: {
    flex: 1,
    margin: 5,
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 2,
  },
  photoImage: {
    width: '100%',
    height: 150,
  },
  photoInfo: {
    padding: 10,
  },
  photoTitle: {
    fontWeight: '600',
    fontSize: 14,
  },
  photoDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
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
    elevation: 5,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
  },
  fullImage: {
    width: '100%',
    height: '70%',
  },
  modalInfo: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 20,
    marginTop: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  modalDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  modalMeta: {
    fontSize: 12,
    color: '#999',
  },
});