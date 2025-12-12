import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, View, Modal } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/auth-context';
import { userService } from '@/services/user-service';
import { useEffect } from 'react';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [user]);

  // Reload profile when screen comes into focus (e.g., after editing)
  useFocusEffect(
    useCallback(() => {
      loadUserProfile();
    }, [user]),
  );

  const loadUserProfile = async () => {
    if (!user) return;

    const { data } = await userService.getProfile();
    if (data) {
      setDisplayName(data.display_name || 'Runner Name');
    }
    setUserEmail(user.email || 'runner@fittrack.com');
  };

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const handleLogoutConfirm = async () => {
    setShowLogoutModal(false);
    // Sign out clears session in Supabase automatically
    await signOut();
    router.replace('/login');
  };

  const handleLogoutCancel = () => {
    setShowLogoutModal(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Purple Gradient Header */}
        <LinearGradient
          colors={['#8B5CF6', '#6D28D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}>
          <View style={styles.headerCurve} />
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Section */}
          <View style={styles.profileSection}>
            <View style={styles.profilePicture}>
              <IconSymbol name="person.crop.circle" size={60} color="#9CA3AF" />
            </View>
            <ThemedText style={styles.userName} type="title">
              {displayName || 'Runner Name'}
            </ThemedText>
            <ThemedText style={styles.userEmail} type="default">
              {userEmail}
            </ThemedText>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsSection}>
            <ActionButton
              icon="person.crop.circle"
              label="Edit Profile"
              onPress={() => router.push('/edit-profile')}
            />
            <ActionButton icon="lock.fill" label="Change Password" onPress={() => {}} />
            <ActionButton icon="shield.fill" label="Privacy Policy" onPress={() => {}} />
            <ActionButton icon="questionmark.circle.fill" label="Help & Support" onPress={() => {}} />
            <Pressable style={styles.logoutButton} onPress={handleLogoutClick}>
              <ThemedText style={styles.logoutText} type="defaultSemiBold">
                Logout
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </View>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleLogoutCancel}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText style={styles.modalTitle} type="title">
              Logout
            </ThemedText>
            <ThemedText style={styles.modalMessage} type="default">
              Are you sure you want to log out?
            </ThemedText>
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalCancelButton} onPress={handleLogoutCancel}>
                <ThemedText style={styles.modalCancelText} type="defaultSemiBold">
                  Cancel
                </ThemedText>
              </Pressable>
              <Pressable style={styles.modalLogoutButton} onPress={handleLogoutConfirm}>
                <ThemedText style={styles.modalLogoutText} type="defaultSemiBold">
                  Yes, Logout
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

interface ActionButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
}

function ActionButton({ icon, label, onPress }: ActionButtonProps) {
  return (
    <Pressable style={styles.actionButton} onPress={onPress}>
      <IconSymbol name={icon} size={24} color="#374151" />
      <ThemedText style={styles.actionButtonText} type="defaultSemiBold">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const palette = {
  background: '#0C1626',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  red: '#EF4444',
  purpleLight: '#8B5CF6',
  purpleDark: '#6D28D9',
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  container: {
    flex: 1,
  },
  header: {
    height: 120,
    width: '100%',
    position: 'relative',
  },
  headerCurve: {
    position: 'absolute',
    bottom: -20,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: palette.background,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 24,
  },
  profileSection: {
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
  },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  userEmail: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  actionsSection: {
    gap: 16,
  },
  actionButton: {
    backgroundColor: palette.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    color: palette.text,
    fontSize: 16,
  },
  logoutButton: {
    backgroundColor: palette.red,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalCancelText: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '600',
  },
  modalLogoutButton: {
    flex: 1,
    backgroundColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLogoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
