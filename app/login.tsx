import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/contexts/auth-context';

const palette = {
  background: '#0C1626',
  card: '#2B3548',
  text: '#E6ECF5',
  muted: '#A8B3C9',
  primary: '#12E38C',
  google: '#374357',
  link: '#7DA3FF',
};

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSecure, setIsSecure] = useState(true);
  const [loading, setLoading] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <ThemedText style={styles.heroTitle} type="title">
            FitTrack: A Cross-Platform Fitness Tracker for Runners
          </ThemedText>
        </View>

        <ThemedView style={styles.formCard}>
          <InputField
            icon="envelope.fill"
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <InputField
            icon="lock.fill"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={isSecure}
            rightIcon={isSecure ? 'eye.slash' : 'eye'}
            onRightPress={() => setIsSecure(!isSecure)}
          />
          <Pressable
            style={styles.forgotButton}
            onPress={async () => {
              if (!email) {
                Alert.alert('Error', 'Please enter your email address');
                return;
              }
              setLoading(true);
              const { error } = await resetPassword(email);
              setLoading(false);
              if (error) {
                Alert.alert('Error', error.message);
              } else {
                Alert.alert('Success', 'Password reset email sent! Check your inbox.');
              }
            }}>
            <ThemedText style={styles.linkText} type="defaultSemiBold">
              Forgot your password?
            </ThemedText>
          </Pressable>

          <Pressable
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            disabled={loading}
            onPress={async () => {
              if (!email || !password) {
                Alert.alert('Error', 'Please enter both email and password');
                return;
              }
              
              setLoading(true);
              try {
                const { error } = await signIn({ email, password });
                
                if (error) {
                  setLoading(false);
                  
                  // Check for specific error types and show user-friendly messages
                  let errorMessage = 'Invalid email or password. Please try again.';
                  
                  if (error.message) {
                    const errorMsg = error.message.toLowerCase();
                    
                    // Wrong password errors
                    if (
                      errorMsg.includes('invalid login credentials') ||
                      errorMsg.includes('invalid password') ||
                      errorMsg.includes('password') ||
                      errorMsg.includes('incorrect password')
                    ) {
                      errorMessage = 'Wrong password has been entered. Please try again.';
                    }
                    // Email not found
                    else if (
                      errorMsg.includes('user not found') ||
                      errorMsg.includes('email not found') ||
                      errorMsg.includes('no user found')
                    ) {
                      errorMessage = 'No account found with this email. Please sign up first.';
                    }
                    // Email not confirmed
                    else if (errorMsg.includes('email not confirmed') || errorMsg.includes('email not verified')) {
                      errorMessage = 'Please verify your email address before logging in.';
                    }
                    // Use original message if it's clear
                    else {
                      errorMessage = error.message;
                    }
                  }
                  
                  Alert.alert('Login Failed', errorMessage);
                } else {
                  // Success - AuthGuard will handle navigation
                  // Small delay to ensure auth state updates
                  setTimeout(() => {
                    setLoading(false);
                    router.replace('/(tabs)');
                  }, 100);
                }
              } catch (err) {
                setLoading(false);
                Alert.alert('Error', 'An unexpected error occurred. Please try again.');
                console.error('Login error:', err);
              }
            }}>
            <ThemedText style={styles.primaryText} type="defaultSemiBold">
              {loading ? 'LOGGING IN...' : 'LOGIN'}
            </ThemedText>
          </Pressable>

          <Pressable
            style={styles.googleButton}
            onPress={() => {
              Alert.alert('Coming Soon', 'Google authentication will be available soon');
            }}>
            <View style={styles.googleContent}>
              <View style={styles.googleIconContainer}>
                <Image
                  source={{
                    uri: 'https://developers.google.com/identity/images/g-logo.png',
                  }}
                  style={styles.googleIcon}
                  contentFit="contain"
                  transition={200}
                />
              </View>
              <ThemedText style={styles.googleText} type="defaultSemiBold">
                CONTINUE WITH GOOGLE
              </ThemedText>
            </View>
          </Pressable>
        </ThemedView>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText} type="default">
            Don&apos;t Have An Account?{' '}
          </ThemedText>
          <Pressable onPress={() => router.push('/signup')}>
            <ThemedText style={styles.signupText} type="defaultSemiBold">
              SignUp
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface InputFieldProps {
  icon: Parameters<typeof IconSymbol>[0]['name'];
  placeholder: string;
  value: string;
  secureTextEntry?: boolean;
  onChangeText: (text: string) => void;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  rightIcon?: Parameters<typeof IconSymbol>[0]['name'];
  onRightPress?: () => void;
}

function InputField({
  icon,
  placeholder,
  value,
  secureTextEntry,
  onChangeText,
  keyboardType = 'default',
  autoCapitalize = 'none',
  rightIcon,
  onRightPress,
}: InputFieldProps) {
  return (
    <View style={styles.inputRow}>
      <IconSymbol name={icon} color={palette.muted} size={18} />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
      {rightIcon ? (
        <Pressable onPress={onRightPress} hitSlop={12}>
          <IconSymbol name={rightIcon} color={palette.muted} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 28,
  },
  hero: {
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: 'center',
  },
  heroTitle: {
    textAlign: 'center',
    fontSize: 32,
    lineHeight: 40,
    color: palette.text,
  },
  formCard: {
    backgroundColor: '#1A2436',
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    color: palette.text,
    fontSize: 16,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  linkText: {
    color: palette.link,
  },
  primaryButton: {
    backgroundColor: palette.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: palette.background,
    letterSpacing: 0.5,
  },
  googleButton: {
    backgroundColor: palette.google,
    borderRadius: 14,
    paddingVertical: 14,
  },
  googleContent: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  googleIconContainer: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIcon: {
    width: 20,
    height: 20,
  },
  googleText: {
    color: palette.text,
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: palette.muted,
  },
  signupText: {
    color: palette.link,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

