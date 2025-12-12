import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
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

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSecure, setIsSecure] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp({
        email,
        password,
        displayName: displayName || undefined,
      });

      if (error) {
        setLoading(false);
        Alert.alert('Sign Up Failed', error.message || 'Failed to create account. Please try again.');
      } else {
        // Success - AuthGuard will handle navigation automatically
        // Small delay to ensure auth state updates
        setTimeout(() => {
          setLoading(false);
          router.replace('/(tabs)');
        }, 200);
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
      console.error('Signup error:', err);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <ThemedText style={styles.heroTitle} type="title">
            Create Your Account
          </ThemedText>
          <ThemedText style={styles.heroSubtitle} type="default">
            Join FitTrack and start tracking your runs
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
            icon="person.crop.circle"
            placeholder="Display Name (Optional)"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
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
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            disabled={loading}
            onPress={handleSignUp}>
            <ThemedText style={styles.primaryText} type="defaultSemiBold">
              {loading ? 'CREATING ACCOUNT...' : 'SIGN UP'}
            </ThemedText>
          </Pressable>
        </ThemedView>

        <View style={styles.footer}>
          <ThemedText style={styles.footerText} type="default">
            Already have an account?{' '}
          </ThemedText>
          <Pressable onPress={() => router.replace('/login')}>
            <ThemedText style={styles.loginText} type="defaultSemiBold">
              Login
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
    gap: 8,
  },
  heroTitle: {
    textAlign: 'center',
    fontSize: 28,
    color: palette.text,
  },
  heroSubtitle: {
    textAlign: 'center',
    fontSize: 16,
    color: palette.muted,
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
  primaryButton: {
    backgroundColor: palette.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: {
    color: palette.background,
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
  loginText: {
    color: palette.link,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

