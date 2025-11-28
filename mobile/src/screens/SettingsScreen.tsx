import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SettingsScreen = () => {
  const [apiUrl, setApiUrl] = useState<string>('');
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [tempUrl, setTempUrl] = useState<string>('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedUrl = await AsyncStorage.getItem('apiUrl');
        const savedNotifications = await AsyncStorage.getItem('notificationsEnabled');
        const savedSound = await AsyncStorage.getItem('soundEnabled');
        const savedVibration = await AsyncStorage.getItem('vibrationEnabled');

        if (savedUrl) setApiUrl(savedUrl);
        if (savedNotifications) setNotificationsEnabled(JSON.parse(savedNotifications));
        if (savedSound) setSoundEnabled(JSON.parse(savedSound));
        if (savedVibration) setVibrationEnabled(JSON.parse(savedVibration));
      } catch (error) {
        console.error('خطأ في تحميل الإعدادات:', error);
      }
    };

    loadSettings();
  }, []);

  const handleSaveUrl = async () => {
    if (!tempUrl.trim()) {
      Alert.alert('خطأ', 'يرجى إدخال رابط صحيح');
      return;
    }

    try {
      await AsyncStorage.setItem('apiUrl', tempUrl);
      setApiUrl(tempUrl);
      setIsEditingUrl(false);
      Alert.alert('نجح', 'تم حفظ الرابط بنجاح');
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ في حفظ الرابط');
    }
  };

  const handleToggleNotifications = async (value: boolean) => {
    try {
      setNotificationsEnabled(value);
      await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(value));
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ في حفظ الإعدادات');
    }
  };

  const handleToggleSound = async (value: boolean) => {
    try {
      setSoundEnabled(value);
      await AsyncStorage.setItem('soundEnabled', JSON.stringify(value));
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ في حفظ الإعدادات');
    }
  };

  const handleToggleVibration = async (value: boolean) => {
    try {
      setVibrationEnabled(value);
      await AsyncStorage.setItem('vibrationEnabled', JSON.stringify(value));
    } catch (error) {
      Alert.alert('خطأ', 'حدث خطأ في حفظ الإعدادات');
    }
  };

  const handleClearCache = async () => {
    Alert.alert(
      'تأكيد',
      'هل تريد حذف جميع البيانات المحفوظة محليًا؟',
      [
        { text: 'إلغاء', onPress: () => {}, style: 'cancel' },
        {
          text: 'حذف',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              Alert.alert('نجح', 'تم حذف البيانات بنجاح');
            } catch (error) {
              Alert.alert('خطأ', 'حدث خطأ في حذف البيانات');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>الإعدادات</Text>
          <Text style={styles.headerSubtitle}>تخصيص التطبيق</Text>
        </View>

        {/* API Configuration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>إعدادات الاتصال</Text>
          
          <View style={styles.settingCard}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingLabel}>رابط الخادم</Text>
              <TouchableOpacity
                onPress={() => {
                  setTempUrl(apiUrl);
                  setIsEditingUrl(true);
                }}
              >
                <Text style={styles.editButton}>تعديل</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.settingValue} numberOfLines={2}>
              {apiUrl || 'لم يتم تعيين رابط'}
            </Text>
          </View>

          {isEditingUrl && (
            <View style={styles.editContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="أدخل رابط الخادم"
                value={tempUrl}
                onChangeText={setTempUrl}
                placeholderTextColor="#9ca3af"
              />
              <View style={styles.buttonGroup}>
                <TouchableOpacity
                  style={[styles.button, styles.primaryButton]}
                  onPress={handleSaveUrl}
                >
                  <Text style={styles.buttonText}>حفظ</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.secondaryButton]}
                  onPress={() => setIsEditingUrl(false)}
                >
                  <Text style={styles.secondaryButtonText}>إلغاء</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>إشعارات</Text>
          
          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: '#d1d5db', true: '#86efac' }}
                thumbColor={notificationsEnabled ? '#10b981' : '#f3f4f6'}
              />
              <Text style={styles.settingLabel}>تفعيل الإشعارات</Text>
            </View>
          </View>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <Switch
                value={soundEnabled}
                onValueChange={handleToggleSound}
                trackColor={{ false: '#d1d5db', true: '#86efac' }}
                thumbColor={soundEnabled ? '#10b981' : '#f3f4f6'}
                disabled={!notificationsEnabled}
              />
              <Text style={[
                styles.settingLabel,
                !notificationsEnabled && styles.disabledText
              ]}>
                صوت الإشعار
              </Text>
            </View>
          </View>

          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <Switch
                value={vibrationEnabled}
                onValueChange={handleToggleVibration}
                trackColor={{ false: '#d1d5db', true: '#86efac' }}
                thumbColor={vibrationEnabled ? '#10b981' : '#f3f4f6'}
                disabled={!notificationsEnabled}
              />
              <Text style={[
                styles.settingLabel,
                !notificationsEnabled && styles.disabledText
              ]}>
                اهتزاز الإشعار
              </Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>حول التطبيق</Text>
          
          <View style={styles.settingCard}>
            <Text style={styles.settingLabel}>الإصدار</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>

          <View style={styles.settingCard}>
            <Text style={styles.settingLabel}>المطور</Text>
            <Text style={styles.settingValue}>فريق مَلاذ</Text>
          </View>

          <View style={styles.settingCard}>
            <Text style={styles.settingLabel}>الوصف</Text>
            <Text style={styles.settingValue}>
              تطبيق إسلامي متكامل لتذكرك بأذكار اليوم والليل، صدقة جارية لأختي ولوالد صديقتي
            </Text>
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>خطر</Text>
          
          <TouchableOpacity
            style={styles.dangerButton}
            onPress={handleClearCache}
          >
            <Text style={styles.dangerButtonText}>حذف جميع البيانات المحفوظة</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            صدقة جارية لأختي ولوالد صديقتي
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e40af',
    textAlign: 'right',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'right',
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
    textAlign: 'right',
  },
  settingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#1e40af',
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    textAlign: 'right',
    flex: 1,
  },
  settingValue: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'right',
  },
  editButton: {
    fontSize: 12,
    color: '#1e40af',
    fontWeight: 'bold',
    paddingHorizontal: 8,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  disabledText: {
    opacity: 0.5,
  },
  editContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1f2937',
    marginBottom: 12,
    textAlign: 'right',
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#1e40af',
  },
  secondaryButton: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  dangerButton: {
    backgroundColor: '#fee2e2',
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#dc2626',
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'right',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default SettingsScreen;
