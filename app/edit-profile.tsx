import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { userService } from '@/services/user-service';

const palette = {
  background: '#E9D5FF', // Light purple background
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  inputBg: '#F3F4F6', // Light grey input background
  primary: '#F97316', // Orange button
  border: '#E5E7EB',
};

export default function EditProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [gender, setGender] = useState('');
  const [weight, setWeight] = useState<string>('');
  const [height, setHeight] = useState<string>('');
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'mi'>('km');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;

    const { data, error } = await userService.getProfile();
    if (data) {
      setName(data.display_name || '');
      setEmail(user.email || '');
      // Format date for display (YYYY-MM-DD to MM/DD/YYYY)
      if (data.date_of_birth) {
        const date = new Date(data.date_of_birth);
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const year = date.getFullYear();
        setDateOfBirth(`${month}/${day}/${year}`);
      } else {
        setDateOfBirth('');
      }
      setGender(data.gender || '');
      setDistanceUnit(data.distance_unit || 'km');

      // Convert weight and height based on user's unit preference
      if (data.weight_kg) {
        if (data.distance_unit === 'mi') {
          // Convert kg to lbs (1 kg = 2.20462 lbs)
          const weightLbs = (data.weight_kg * 2.20462).toFixed(1);
          setWeight(weightLbs);
        } else {
          setWeight(data.weight_kg.toString());
        }
      } else {
        setWeight('');
      }

      if (data.height_cm) {
        if (data.distance_unit === 'mi') {
          // Convert cm to feet/inches
          const totalInches = data.height_cm / 2.54;
          const feet = Math.floor(totalInches / 12);
          const inches = Math.round(totalInches % 12);
          setHeight(`${feet}'${inches}"`);
        } else {
          setHeight(data.height_cm.toString());
        }
      } else {
        setHeight('');
      }
    }
  };

  const parseDate = (dateString: string): string | null => {
    if (!dateString || dateString.trim() === '' || dateString.toLowerCase() === 'null') {
      return null;
    }

    // Try MM/DD/YYYY format
    const mmddyyyy = dateString.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (mmddyyyy) {
      const [, month, day, year] = mmddyyyy;
      // Return in ISO format (YYYY-MM-DD) for database
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    // Try YYYY-MM-DD format (already correct)
    const yyyymmdd = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (yyyymmdd) {
      return dateString;
    }

    return null;
  };

  const parseWeight = (weightString: string, unit: 'km' | 'mi'): number | null => {
    if (!weightString || weightString.trim() === '') {
      return null;
    }

    const weightValue = parseFloat(weightString);
    if (isNaN(weightValue)) {
      return null;
    }

    // If user uses imperial, convert lbs to kg
    if (unit === 'mi') {
      return parseFloat((weightValue / 2.20462).toFixed(2));
    }

    // Already in kg
    return weightValue;
  };

  const parseHeight = (heightString: string, unit: 'km' | 'mi'): number | null => {
    if (!heightString || heightString.trim() === '') {
      return null;
    }

    // If imperial format (e.g., "5'10" or "5'10")
    const imperialMatch = heightString.match(/^(\d+)'(\d+)"?$/);
    if (imperialMatch && unit === 'mi') {
      const [, feet, inches] = imperialMatch;
      const totalInches = parseInt(feet) * 12 + parseInt(inches);
      // Convert inches to cm (1 inch = 2.54 cm)
      return parseFloat((totalInches * 2.54).toFixed(2));
    }

    // Try parsing as number (cm for metric)
    const heightValue = parseFloat(heightString);
    if (!isNaN(heightValue)) {
      return heightValue;
    }

    return null;
  };

  const handleSave = async () => {
    if (!user) return;

    // Validate name is not empty
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a username');
      return;
    }

    setLoading(true);
    try {
      const dateOfBirthFormatted = parseDate(dateOfBirth);
      const weightKg = parseWeight(weight, distanceUnit);
      const heightCm = parseHeight(height, distanceUnit);

      const { error } = await userService.updateProfile({
        display_name: name.trim(),
        date_of_birth: dateOfBirthFormatted,
        gender: gender.trim() || null,
        weight_kg: weightKg,
        height_cm: heightCm,
      });

      if (error) {
        setLoading(false);
        // Check if it's a username taken error
        if (error.message.includes('Username is taken') || error.message.includes('username is taken')) {
          Alert.alert('Username Taken', 'This username is already taken. Please choose another username.');
        } else {
          Alert.alert('Error', error.message || 'Failed to update profile');
        }
      } else {
        // Success - close modal immediately
        setLoading(false);
        router.back();
        
        // Show toast notification after modal closes (on profile screen)
        setTimeout(() => {
          showToast('Saved Changes');
        }, 400);
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Error', 'An unexpected error occurred');
      console.error('Update profile error:', err);
    }
  };


  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <ThemedText style={styles.title} type="title">
            Edit Profile
          </ThemedText>

          {/* Name Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="person.crop.circle" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor={palette.muted}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>

          {/* Email Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="envelope.fill" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={palette.muted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={false}
            />
          </View>

          {/* Date Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="calendar" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder="mm/dd/yyyy"
              placeholderTextColor={palette.muted}
              value={dateOfBirth || ''}
              onChangeText={setDateOfBirth}
              keyboardType="numeric"
            />
          </View>

          {/* Gender Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="person.crop.circle" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder="Gender"
              placeholderTextColor={palette.muted}
              value={gender}
              onChangeText={setGender}
              autoCapitalize="words"
            />
          </View>

          {/* Weight Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="scalemass.fill" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder={distanceUnit === 'mi' ? 'Weight (lbs)' : 'Weight (kg)'}
              placeholderTextColor={palette.muted}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
            />
          </View>

          {/* Height Field */}
          <View style={styles.inputContainer}>
            <IconSymbol name="ruler.fill" size={20} color={palette.muted} />
            <TextInput
              style={styles.input}
              placeholder={distanceUnit === 'mi' ? "Height (ft'in\")" : 'Height (cm)'}
              placeholderTextColor={palette.muted}
              value={height}
              onChangeText={setHeight}
              keyboardType={distanceUnit === 'mi' ? 'default' : 'decimal-pad'}
            />
          </View>

          {/* Save Button */}
          <Pressable
            style={[styles.saveButton, loading && styles.buttonDisabled]}
            disabled={loading}
            onPress={handleSave}>
            <ThemedText style={styles.saveButtonText} type="defaultSemiBold">
              {loading ? 'SAVING...' : 'SAVE CHANGES'}
            </ThemedText>
          </Pressable>

          {/* Cancel Button */}
          <Pressable style={styles.cancelButton} onPress={() => router.back()}>
            <ThemedText style={styles.cancelButtonText} type="defaultSemiBold">
              Cancel
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: palette.card,
    borderRadius: 16,
    padding: 24,
    gap: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: palette.text,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.inputBg,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: palette.text,
  },
  saveButton: {
    backgroundColor: palette.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: palette.border,
  },
  cancelButtonText: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

