import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Notification {
  id: number;
  azkarId: number;
  isEnabled: number;
  notificationTime: string;
  notificationDays: string;
}

const NotificationsScreen = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiUrl, setApiUrl] = useState<string>('');

  useEffect(() => {
    const initializeAndFetchNotifications = async () => {
      try {
        const savedApiUrl = await AsyncStorage.getItem('apiUrl');
        if (savedApiUrl) {
          setApiUrl(savedApiUrl);
          await fetchNotifications(savedApiUrl);
        }
      } catch (error) {
        console.error('خطأ في تحميل الإشعارات:', error);
        Alert.alert('خطأ', 'حدث خطأ في تحميل الإشعارات');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAndFetchNotifications();
  }, []);

  const fetchNotifications = async (url: string) => {
    try {
      setIsLoading(true);
      const response = await axios.post(`${url}/api/trpc/notifications.list`, {
        json: {},
      });

      if (response.data.result && response.data.result.data) {
        setNotifications(response.data.result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب الإشعارات:', error);
      // لا نعرض تنبيه هنا لأنه قد لا يكون هناك إشعارات بعد
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleNotification = async (notification: Notification) => {
    try {
      const newStatus = notification.isEnabled === 1 ? 0 : 1;
      await axios.post(`${apiUrl}/api/trpc/notifications.upsert`, {
        json: {
          azkarId: notification.azkarId,
          isEnabled: newStatus,
          notificationTime: notification.notificationTime,
          notificationDays: notification.notificationDays,
        },
      });

      // تحديث الحالة المحلية
      const updatedNotifications = notifications.map(n =>
        n.id === notification.id ? { ...n, isEnabled: newStatus } : n
      );
      setNotifications(updatedNotifications);
      Alert.alert('نجح', 'تم تحديث الإشعار بنجاح');
    } catch (error) {
      console.error('خطأ في تحديث الإشعار:', error);
      Alert.alert('خطأ', 'حدث خطأ في تحديث الإشعار');
    }
  };

  const getDaysLabel = (daysString: string) => {
    const days = daysString.split(',').map(Number);
    const daysLabels = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    
    if (days.length === 7) {
      return 'كل أيام الأسبوع';
    }
    
    if (days.length === 5 && !days.includes(5) && !days.includes(6)) {
      return 'أيام العمل';
    }
    
    return days.map(d => daysLabels[d]).join('، ');
  };

  const renderNotificationItem = ({ item }: { item: Notification }) => (
    <View style={styles.notificationCard}>
      <View style={styles.notificationHeader}>
        <Switch
          value={item.isEnabled === 1}
          onValueChange={() => handleToggleNotification(item)}
          trackColor={{ false: '#d1d5db', true: '#86efac' }}
          thumbColor={item.isEnabled === 1 ? '#10b981' : '#f3f4f6'}
        />
        <View style={styles.notificationInfo}>
          <Text style={styles.notificationTime}>{item.notificationTime}</Text>
          <Text style={styles.notificationDays}>{getDaysLabel(item.notificationDays)}</Text>
        </View>
      </View>
      <View style={styles.notificationStatus}>
        <Text style={[
          styles.statusBadge,
          item.isEnabled === 1 ? styles.statusActive : styles.statusInactive
        ]}>
          {item.isEnabled === 1 ? 'مفعل' : 'معطل'}
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e40af" />
          <Text style={styles.loadingText}>جاري تحميل الإشعارات...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الإشعارات</Text>
        <Text style={styles.headerSubtitle}>إدارة إشعاراتك</Text>
      </View>

      {notifications.length > 0 ? (
        <FlatList
          data={notifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          scrollEnabled={true}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>لا توجد إشعارات مفعلة</Text>
          <Text style={styles.emptySubtext}>
            يمكنك إضافة إشعارات من لوحة التحكم
          </Text>
        </View>
      )}

      {/* Info Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>💡 نصيحة</Text>
        <Text style={styles.infoText}>
          يمكنك تفعيل أو تعطيل الإشعارات في أي وقت. تأكد من تفعيل الإشعارات في إعدادات الجهاز للحصول على التنبيهات.
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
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
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  notificationCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#1e40af',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  notificationInfo: {
    flex: 1,
    marginRight: 12,
  },
  notificationTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'right',
  },
  notificationDays: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'right',
  },
  notificationStatus: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 12,
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
    textAlign: 'center',
  },
  statusActive: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
  },
  statusInactive: {
    backgroundColor: '#f3f4f6',
    color: '#6b7280',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#1e40af',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#1f2937',
    lineHeight: 20,
    textAlign: 'right',
  },
});

export default NotificationsScreen;
