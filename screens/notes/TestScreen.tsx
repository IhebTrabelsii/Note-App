import React, { useState, useEffect } from 'react';
import { View, Text, Button, Alert, ScrollView, StyleSheet } from 'react-native';
import { supabase } from '../../utils/supabase';

export default function TestScreen() {
  const [logs, setLogs] = useState<string[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [userId, setUserId] = useState<string>('');

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toISOString().split('T')[1]}: ${message}`]);
  };

  const testAll = async () => {
    addLog('🔍 Début des tests...');
    
    try {
      // 1. Test authentification
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        addLog('❌ Utilisateur non connecté');
        return;
      }
      setUserId(user.id);
      addLog(`✅ Utilisateur: ${user.email} (${user.id.substring(0, 8)}...)`);
      
      // 2. Créer une note de test
      addLog('📝 Création note de test...');
      const { data: newNote, error: createError } = await supabase
        .from('notes')
        .insert({
          user_id: user.id,
          titre: 'Note de test DELETE',
          contenu: 'Cette note sert à tester la suppression'
        })
        .select()
        .single();
      
      if (createError) {
        addLog(`❌ Erreur création: ${createError.message}`);
        return;
      }
      
      addLog(`✅ Note créée: ${newNote.id.substring(0, 8)}...`);
      setNotes([newNote]);
      
      // 3. Tester la lecture
      addLog('👀 Test lecture note...');
      const { data: readData, error: readError } = await supabase
        .from('notes')
        .select('*')
        .eq('id', newNote.id)
        .single();
      
      if (readError) {
        addLog(`❌ Erreur lecture: ${readError.message}`);
      } else {
        addLog(`✅ Note lue: ${readData.titre}`);
      }
      
      // 4. Tester la suppression
      addLog('🗑️ Test suppression...');
      const { error: deleteError } = await supabase
        .from('notes')
        .delete()
        .eq('id', newNote.id);
      
      if (deleteError) {
        addLog(`❌ Erreur suppression: ${deleteError.message}`);
        addLog(`Code: ${deleteError.code}`);
        addLog(`Détails: ${deleteError.details}`);
      } else {
        addLog('✅ Suppression réussie!');
        setNotes([]);
      }
      
    } catch (error: any) {
      addLog(`💥 Erreur inattendue: ${error.message}`);
    }
  };

  const testRLS = async () => {
    addLog('🔐 Test des politiques RLS...');
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        addLog('❌ Utilisateur non connecté');
        return;
      }
      
      // Tester les 4 opérations CRUD
      const operations = [
        { name: 'SELECT', query: supabase.from('notes').select('count') },
        { name: 'INSERT', query: supabase.from('notes').insert({ 
          user_id: user.id, 
          titre: 'Test RLS' 
        }) },
        { name: 'UPDATE', query: supabase.from('notes').update({ 
          titre: 'Updated' 
        }).eq('user_id', user.id) },
        { name: 'DELETE', query: supabase.from('notes').delete().eq('user_id', user.id) }
      ];
      
      for (const op of operations) {
        const { error } = await op.query;
        if (error) {
          addLog(`❌ ${op.name}: ${error.code} - ${error.message}`);
        } else {
          addLog(`✅ ${op.name}: OK`);
        }
      }
      
    } catch (error: any) {
      addLog(`💥 Erreur RLS: ${error.message}`);
    }
  };

  const clearLogs = () => setLogs([]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Test de Suppression</Text>
      
      <View style={styles.buttonContainer}>
        <Button title="Test complet" onPress={testAll} />
        <Button title="Test RLS seulement" onPress={testRLS} />
        <Button title="Effacer logs" onPress={clearLogs} color="#FF3B30" />
      </View>
      
      {userId && (
        <Text style={styles.userInfo}>
          User ID: {userId.substring(0, 16)}...
        </Text>
      )}
      
      {notes.length > 0 && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesTitle}>Notes de test:</Text>
          {notes.map(note => (
            <View key={note.id} style={styles.noteCard}>
              <Text>{note.titre}</Text>
              <Text style={styles.noteId}>{note.id.substring(0, 16)}...</Text>
            </View>
          ))}
        </View>
      )}
      
      <ScrollView style={styles.logsContainer}>
        <Text style={styles.logsTitle}>Logs:</Text>
        {logs.map((log, index) => (
          <Text key={index} style={styles.log}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  buttonContainer: {
    gap: 10,
    marginBottom: 20,
  },
  userInfo: {
    backgroundColor: '#E8F4FF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    fontFamily: 'monospace',
    fontSize: 12,
  },
  notesContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  notesTitle: {
    fontWeight: 'bold',
    marginBottom: 10,
  },
  noteCard: {
    backgroundColor: '#f9f9f9',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  noteId: {
    fontSize: 10,
    color: '#666',
    fontFamily: 'monospace',
  },
  logsContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 15,
  },
  logsTitle: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  log: {
    color: '#00ff00',
    fontFamily: 'monospace',
    fontSize: 12,
    marginBottom: 5,
  },
});