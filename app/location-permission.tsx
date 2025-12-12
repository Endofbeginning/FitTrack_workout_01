import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { LinearGradient } from 'expo-linear-gradient';

export default function LocationPermissionScreen() {
  const router = useRouter();

  async function handleAllowLocation() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        router.replace('/(tabs)');
      } else {
        // Permission denied, but still allow user to continue
        router.replace('/(tabs)');
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      router.replace('/(tabs)');
    }
  }

  function handleNotNow() {
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.content}>
        {/* Illustration */}
        <View style={styles.illustrationContainer}>
          <View style={styles.locationPinContainer}>
            <IconSymbol name="location.fill" size={80} color="#FF3B30" />
            <View style={styles.locationPinCenter} />
          </View>
          <View style={styles.cloudContainer}>
            <View style={styles.cloudLeft}>
              <IconSymbol name="cloud.fill" size={24} color="#007AFF" />
            </View>
            <View style={styles.cloudRight}>
              <IconSymbol name="cloud.fill" size={24} color="#007AFF" />
            </View>
          </View>
          <View style={styles.dashedLine} />
        </View>

        {/* Title */}
        <ThemedText style={styles.title} type="title">
          Allow your location
        </ThemedText>

        {/* Description */}
        <ThemedText style={styles.description} type="default">
          We will need your location to give you better experience.
        </ThemedText>

        {/* Buttons */}
        <View style={styles.buttonContainer}>
          <Pressable style={styles.allowButton} onPress={handleAllowLocation}>
            <LinearGradient
              colors={['#FF3B30', '#FF6B5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.allowButtonGradient}>
              <ThemedText style={styles.allowButtonText} type="defaultSemiBold">
                Sure, I'd Like that
              </ThemedText>
            </LinearGradient>
          </Pressable>

          <Pressable style={styles.notNowButton} onPress={handleNotNow}>
            <ThemedText style={styles.notNowText} type="defaultSemiBold">
              Not now
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  illustrationContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 48,
    position: 'relative',
    height: 200,
    width: '100%',
  },
  locationPinContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationPinCenter: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFD700',
    top: 20,
  },
  cloudContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudLeft: {
    position: 'absolute',
    left: 20,
    top: 50,
  },
  cloudRight: {
    position: 'absolute',
    right: 20,
    top: 50,
  },
  dashedLine: {
    position: 'absolute',
    bottom: 40,
    width: '60%',
    height: 2,
    borderTopWidth: 2,
    borderTopColor: '#007AFF',
    borderStyle: 'dashed',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 22,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  allowButton: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  allowButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  notNowButton: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notNowText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: '600',
  },
});

