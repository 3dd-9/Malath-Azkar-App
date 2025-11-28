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
  ScrollView,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Azkar {
  id: number;
  title: string;
  content: string;
  category: string;
  arabicCategory: string;
  repetitions: number;
  source?: string;
  benefits?: string;
}

const HomeScreen = ({ navigation }: any) => {
  const [azkarList, setAzkarList] = useState<Azkar[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [apiUrl, setApiUrl] = useState<string>('');

  const categories = [
    { key: 'all', label: 'الكل' },
    { key: 'morning', label: 'الصباح' },
    { key: 'evening', label: 'المساء' },
    { key: 'sleep', label: 'النوم' },
    { key: 'prayer', label: 'الصلاة' },
  ];

  useEffect(() => {
    const initializeAndFetchAzkar = async () => {
      try {
        const savedApiUrl = await AsyncStorage.getItem('apiUrl');
        if (savedApiUrl) {
          setApiUrl(savedApiUrl);
          await fetchAzkar(savedApiUrl);
        }
      } catch (error) {
        console.error('خطأ في تحميل الأذكار:', error);
        Alert.alert('خطأ', 'حدث خطأ في تحميل الأذكار');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAndFetchAzkar();
  }, []);

  const fetchAzkar = async (url: string) => {
    try {
      setIsLoading(true);
      const response = await axios.post(`${url}/api/trpc/azkar.list`, {
        json: selectedCategory === 'all' ? {} : { category: selectedCategory },
      });

      if (response.data.result && response.data.result.data) {
        setAzkarList(response.data.result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب الأذكار:', error);
      Alert.alert('خطأ', 'حدث خطأ في جلب الأذكار');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    if (apiUrl) {
      fetchAzkar(apiUrl);
    }
  };

  const handleAzkarPress = (azkar: Azkar) => {
    navigation.navigate('AzkarDetail', { azkar });
  };

  const renderAzkarItem = ({ item }: { item: Azkar }) => (
    <TouchableOpacity
      style={styles.azkarCard}
      onPress={() => handleAzkarPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardCategory}>{item.arabicCategory}</Text>
      </View>
      <Text style={styles.cardContent} numberOfLines={3}>
        {item.content}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={styles.repetitions}>
          التكرارات: {item.repetitions}
        </Text>
        {item.source && (
          <Text style={styles.source}>
            المصدر: {item.source}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderCategoryButton = (category: { key: string; label: string }) => (
    <TouchableOpacity
      key={category.key}
      style={[
        styles.categoryButton,
        selectedCategory === category.key && styles.categoryButtonActive,
      ]}
      onPress={() => handleCategoryChange(category.key)}
    >
      <Text
        style={[
          styles.categoryButtonText,
          selectedCategory === category.key && styles.categoryButtonTextActive,
        ]}
      >
        {category.label}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading && azkarList.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1e40af" />
          <Text style={styles.loadingText}>جاري تحميل الأذكار...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>أذكار اليوم</Text>
        <Text style={styles.headerSubtitle}>اختر فئة الأذكار</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesContainer}
        contentContainerStyle={styles.categoriesContent}
      >
        {categories.map(renderCategoryButton)}
      </ScrollView>

      {azkarList.length > 0 ? (
        <FlatList
          data={azkarList}
          renderItem={renderAzkarItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          scrollEnabled={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>لا توجد أذكار في هذه الفئة</Text>
        </View>
      )}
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
  categoriesContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  categoriesContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  categoryButtonActive: {
    backgroundColor: '#1e40af',
    borderColor: '#1e40af',
  },
  categoryButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  azkarCard: {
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
  cardHeader: {
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'right',
  },
  cardCategory: {
    fontSize: 12,
    color: '#1e40af',
    marginTop: 4,
    textAlign: 'right',
  },
  cardContent: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 22,
    textAlign: 'right',
    marginBottom: 12,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 12,
  },
  repetitions: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'right',
  },
  source: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'right',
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
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default HomeScreen;
