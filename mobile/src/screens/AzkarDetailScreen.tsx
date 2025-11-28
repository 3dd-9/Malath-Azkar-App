import React, { useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';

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

const AzkarDetailScreen = ({ route, navigation }: any) => {
  const { azkar } = route.params as { azkar: Azkar };
  const [currentRepetition, setCurrentRepetition] = useState(1);
  const [isCompleted, setIsCompleted] = useState(false);

  const handleNextRepetition = () => {
    if (currentRepetition < azkar.repetitions) {
      setCurrentRepetition(currentRepetition + 1);
    } else {
      setIsCompleted(true);
      Alert.alert('ممتاز!', 'لقد أكملت هذا الذكر');
    }
  };

  const handleReset = () => {
    setCurrentRepetition(1);
    setIsCompleted(false);
  };

  const handleAddToFavorites = () => {
    Alert.alert('تم', 'تمت إضافة الذكر إلى المفضلة');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header Card */}
        <View style={styles.headerCard}>
          <Text style={styles.title}>{azkar.title}</Text>
          <Text style={styles.category}>{azkar.arabicCategory}</Text>
        </View>

        {/* Main Content */}
        <View style={styles.contentCard}>
          <Text style={styles.contentLabel}>نص الذكر</Text>
          <Text style={styles.content}>{azkar.content}</Text>
        </View>

        {/* Repetition Counter */}
        <View style={styles.counterCard}>
          <Text style={styles.counterLabel}>التكرارات</Text>
          <View style={styles.counterContainer}>
            <Text style={styles.counterText}>
              {currentRepetition} / {azkar.repetitions}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${(currentRepetition / azkar.repetitions) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Benefits */}
        {azkar.benefits && (
          <View style={styles.benefitsCard}>
            <Text style={styles.benefitsLabel}>الفوائد</Text>
            <Text style={styles.benefitsText}>{azkar.benefits}</Text>
          </View>
        )}

        {/* Source */}
        {azkar.source && (
          <View style={styles.sourceCard}>
            <Text style={styles.sourceLabel}>المصدر</Text>
            <Text style={styles.sourceText}>{azkar.source}</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleNextRepetition}
            disabled={isCompleted}
          >
            <Text style={styles.buttonText}>
              {isCompleted ? 'تم الإكمال ✓' : 'التكرار التالي'}
            </Text>
          </TouchableOpacity>

          {isCompleted && (
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={handleReset}
            >
              <Text style={styles.secondaryButtonText}>إعادة تعيين</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.button, styles.favoriteButton]}
            onPress={handleAddToFavorites}
          >
            <Text style={styles.buttonText}>❤️ إضافة للمفضلة</Text>
          </TouchableOpacity>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerCard: {
    backgroundColor: '#1e40af',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'right',
    marginBottom: 8,
  },
  category: {
    fontSize: 14,
    color: '#dbeafe',
    textAlign: 'right',
  },
  contentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#1e40af',
  },
  contentLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 12,
    textAlign: 'right',
  },
  content: {
    fontSize: 16,
    color: '#1f2937',
    lineHeight: 28,
    textAlign: 'right',
  },
  counterCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  counterLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 12,
    textAlign: 'right',
  },
  counterContainer: {
    alignItems: 'center',
  },
  counterText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 12,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },
  benefitsCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  benefitsLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 8,
    textAlign: 'right',
  },
  benefitsText: {
    fontSize: 14,
    color: '#1f2937',
    lineHeight: 22,
    textAlign: 'right',
  },
  sourceCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  sourceLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginBottom: 8,
    textAlign: 'right',
  },
  sourceText: {
    fontSize: 14,
    color: '#1f2937',
    textAlign: 'right',
  },
  actionsContainer: {
    marginBottom: 24,
    gap: 12,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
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
  favoriteButton: {
    backgroundColor: '#ec4899',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
});

export default AzkarDetailScreen;
