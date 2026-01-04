import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { supabase } from '../../utils/supabase';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

// Types
type RootStackParamList = {
  ForgotPassword: undefined;
  Login: undefined;
  ResetPassword: undefined;
};

type ForgotPasswordScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ForgotPassword'>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<ForgotPasswordScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleResetPassword = async () => {
    // Validation email
    if (!email.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre adresse email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Erreur', 'Veuillez entrer une adresse email valide');
      return;
    }

    setLoading(true);
    try {
      // URL de redirection après réinitialisation
      // Note: Pour mobile, vous devez configurer les deep links
      const redirectTo = Platform.OS === 'web' 
        ? `${window.location.origin}/reset-password`
        : 'myapp://reset-password';

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectTo,
      });

      if (error) {
        // Gestion spécifique des erreurs
        if (error.message.includes('user not found')) {
          throw new Error('Aucun compte trouvé avec cet email');
        } else {
          throw error;
        }
      }

      // Succès
      setEmailSent(true);
      Alert.alert(
        'Email envoyé',
        `Un lien de réinitialisation a été envoyé à ${email}. Vérifiez votre boîte de réception.`,
        [{ text: 'OK' }]
      );

    } catch (error: any) {
      console.error('Erreur de réinitialisation:', error);
      Alert.alert(
        'Erreur',
        error.message || 'Impossible d\'envoyer l\'email de réinitialisation'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigation.navigate('Login');
  };

  const handleResendEmail = () => {
    setEmailSent(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bouton retour */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackToLogin}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>

        <View style={styles.content}>
          {/* Icône */}
          <View style={styles.iconContainer}>
            <Ionicons name="lock-closed" size={60} color="#007AFF" />
          </View>

          <Text style={styles.title}>Mot de passe oublié</Text>
          
          {emailSent ? (
            // État après envoi de l'email
            <View style={styles.successContainer}>
              <Ionicons name="checkmark-circle" size={80} color="#34C759" />
              <Text style={styles.successTitle}>Email envoyé !</Text>
              <Text style={styles.successText}>
                Nous avons envoyé un lien de réinitialisation à :
              </Text>
              <Text style={styles.emailSent}>{email}</Text>
              
              <Text style={styles.instructions}>
                📧 Vérifiez votre boîte de réception
                {"\n"}📱 Cliquez sur le lien dans l'email
                {"\n"}🔑 Créez un nouveau mot de passe
              </Text>

              <View style={styles.actionsContainer}>
                <TouchableOpacity
                  style={styles.resendButton}
                  onPress={handleResendEmail}
                >
                  <Text style={styles.resendButtonText}>
                    Renvoyer l'email
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.backToLoginButton}
                  onPress={handleBackToLogin}
                >
                  <Text style={styles.backToLoginText}>
                    Retour à la connexion
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.checkSpam}>
                ⚠️ Si vous ne voyez pas l'email, vérifiez vos courriers indésirables (spam)
              </Text>
            </View>
          ) : (
            // Formulaire de demande de réinitialisation
            <>
              <Text style={styles.subtitle}>
                Entrez votre adresse email pour recevoir un lien de réinitialisation
              </Text>

              {/* Champ Email */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="votre@email.com"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>

              {/* Instructions */}
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>ℹ️ Comment ça marche :</Text>
                <Text style={styles.infoText}>
                  1. Entrez votre email{"\n"}
                  2. Recevez un lien de réinitialisation{"\n"}
                  3. Cliquez sur le lien dans l'email{"\n"}
                  4. Créez un nouveau mot de passe
                </Text>
              </View>

              {/* Bouton d'envoi */}
              <TouchableOpacity
                style={[styles.resetButton, loading && styles.resetButtonDisabled]}
                onPress={handleResetPassword}
                disabled={loading || !email.trim()}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.resetButtonText}>
                    Envoyer le lien de réinitialisation
                  </Text>
                )}
              </TouchableOpacity>

              {/* Lien retour */}
              <TouchableOpacity
                style={styles.loginLink}
                onPress={handleBackToLogin}
              >
                <Text style={styles.loginLinkText}>
                  ← Retour à la connexion
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Note de sécurité */}
          <Text style={styles.securityNote}>
            🔒 Le lien de réinitialisation expire dans 24 heures
          </Text>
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
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 1,
    padding: 10,
  },
  content: {
    padding: 30,
    paddingTop: 70, // Espace pour le bouton retour
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 40,
    lineHeight: 22,
  },
  inputContainer: {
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
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 16,
  },
  infoBox: {
    backgroundColor: '#E8F4FF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 25,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#007AFF',
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  resetButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  resetButtonDisabled: {
    backgroundColor: '#ccc',
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loginLink: {
    alignItems: 'center',
    marginBottom: 30,
  },
  loginLinkText: {
    color: '#007AFF',
    fontSize: 16,
  },
  securityNote: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    fontStyle: 'italic',
  },
  // Styles pour l'état succès
  successContainer: {
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#34C759',
  },
  successText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 10,
  },
  emailSent: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 25,
  },
  instructions: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 30,
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 10,
    width: '100%',
  },
  actionsContainer: {
    width: '100%',
    gap: 15,
    marginBottom: 30,
  },
  resendButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  resendButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  backToLoginButton: {
    borderWidth: 2,
    borderColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  backToLoginText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  checkSpam: {
    fontSize: 12,
    color: '#FF9500',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
  },
});