import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  PanResponder,
} from 'react-native';
import { getAuth } from 'firebase/auth';
import { getDatabase, ref, set, get } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ALL_TIME_SLOTS = [
  '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
  '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM', '11:00 PM'
];

// Time slots after 6 PM for weekdays
const WEEKDAY_SLOTS = ALL_TIME_SLOTS.slice(12); // 6 PM onwards
// Full day for weekends
const WEEKEND_SLOTS = ALL_TIME_SLOTS;

// Calculate the date of next Monday
const getNextMondayDate = () => {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  // Calculate days until next Monday
  // If today is Monday (1), next Monday is in 7 days
  // If today is Sunday (0), next Monday is in 1 day
  // Otherwise, next Monday is (8 - dayOfWeek) days away
  let daysUntilMonday;
  if (dayOfWeek === 0) {
    daysUntilMonday = 1; // Sunday -> Monday is 1 day
  } else {
    daysUntilMonday = 8 - dayOfWeek; // Other days
  }
  
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() + daysUntilMonday);
  
  return nextMonday;
};

// Format date as "January 26, 2026"
const formatDate = (date) => {
  const options = { month: 'long', day: 'numeric', year: 'numeric' };
  return date.toLocaleDateString('en-US', options);
};

// Get the week range string
const getWeekRangeString = () => {
  const nextMonday = getNextMondayDate();
  const nextSunday = new Date(nextMonday);
  nextSunday.setDate(nextMonday.getDate() + 6);
  
  const mondayStr = nextMonday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const sundayStr = nextSunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  
  return `${mondayStr} - ${sundayStr}`;
};

export default function SubmitAvailability({ navigation }) {
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const auth = getAuth();
  const db = getDatabase();

  useEffect(() => {
    loadSavedAvailability();
  }, []);

  const loadSavedAvailability = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        // Input validation: Check if user exists
        if (!user.uid || user.uid.trim() === '') {
          throw new Error('Invalid user ID');
        }

        // Load from Firebase with error handling
        const availabilityRef = ref(db, 'availability/' + user.uid);
        const snapshot = await get(availabilityRef);

        if (snapshot.exists()) {
          const data = snapshot.val();

          // Validate data structure before setting
          if (typeof data === 'object' && data !== null) {
            // Filter out invalid entries
            const validatedData = {};
            Object.keys(data).forEach(key => {
              if (Array.isArray(data[key])) {
                validatedData[key] = data[key];
              }
            });
            setAvailability(validatedData);
          }
        }
      }
    } catch (error) {
      // Error handling: Fail gracefully with user feedback
      console.error('Error loading availability:', error);
      Alert.alert(
        'Loading Error',
        'Could not load your saved availability. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const toggleSlot = (day, time) => {
    // Input validation: Validate day and time parameters
    if (!DAYS.includes(day)) {
      Alert.alert('Error', 'Invalid day selected');
      return;
    }

    const daySlots = getAvailableSlotsForDay(day);
    if (!daySlots.includes(time)) {
      Alert.alert('Error', 'Invalid time slot selected');
      return;
    }

    setAvailability(prev => {
      const currentSlots = prev[day] || [];
      const isSelected = currentSlots.includes(time);

      return {
        ...prev,
        [day]: isSelected
          ? currentSlots.filter(t => t !== time)
          : [...currentSlots, time],
      };
    });
  };

  const getAvailableSlotsForDay = (day) => {
    const isWeekend = day === 'Saturday' || day === 'Sunday';
    return isWeekend ? WEEKEND_SLOTS : WEEKDAY_SLOTS;
  };

  const handleDragStart = (day, time) => {
    setDragStart({ day, time });
  };

  const handleDragEnd = (day, time) => {
    if (!dragStart) return;

    const availableSlots = getAvailableSlotsForDay(day);
    if (dragStart.day !== day) {
      setDragStart(null);
      return; // Can't drag across different days
    }

    const startIndex = availableSlots.indexOf(dragStart.time);
    const endIndex = availableSlots.indexOf(time);

    if (startIndex === -1 || endIndex === -1) {
      setDragStart(null);
      return;
    }

    const minIndex = Math.min(startIndex, endIndex);
    const maxIndex = Math.max(startIndex, endIndex);
    const slotsToSelect = availableSlots.slice(minIndex, maxIndex + 1);

    setAvailability(prev => {
      const currentSlots = prev[day] || [];
      const newSlots = Array.from(new Set([...currentSlots, ...slotsToSelect]));

      return {
        ...prev,
        [day]: newSlots.sort((a, b) => availableSlots.indexOf(a) - availableSlots.indexOf(b)),
      };
    });

    setDragStart(null);
  };

  const isSlotInDragRange = (day, time) => {
    if (!dragStart || dragStart.day !== day) return false;

    const availableSlots = getAvailableSlotsForDay(day);
    const startIndex = availableSlots.indexOf(dragStart.time);
    const currentIndex = availableSlots.indexOf(time);

    if (startIndex === -1 || currentIndex === -1) return false;

    const minIndex = Math.min(startIndex, currentIndex);
    const maxIndex = Math.max(startIndex, currentIndex);

    return currentIndex >= minIndex && currentIndex <= maxIndex;
  };

  const saveAvailability = async () => {
    // Input validation: Check if at least one slot is selected
    const totalSlots = Object.values(availability).reduce(
      (sum, slots) => sum + (Array.isArray(slots) ? slots.length : 0),
      0
    );

    if (totalSlots === 0) {
      Alert.alert(
        'No Availability Selected',
        'Please select at least one time slot before saving.',
        [{ text: 'OK' }]
      );
      return;
    }

    setLoading(true);
    const user = auth.currentUser;

    try {
      if (user) {
        // Validate user authentication
        if (!user.uid) {
          throw new Error('User not authenticated');
        }

        // Prepare data with metadata for tracking
        const dataToSave = {
          ...availability,
          lastUpdated: Date.now(),
          userName: user.displayName || 'Unknown',
          userEmail: user.email || 'unknown@email.com',
          totalSlotsSelected: totalSlots
        };

        // Save to Firebase with error handling
        await set(ref(db, 'availability/' + user.uid), dataToSave);

        Alert.alert('Success', 'Your availability has been saved!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        throw new Error('No user logged in');
      }
    } catch (error) {
      // Error handling: Network or database errors
      console.error('Save error:', error);
      Alert.alert(
        'Save Failed',
        `Could not save your availability: ${error.message}. Please check your internet connection and try again.`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const loadDefault = async () => {
    try {
      // Load from AsyncStorage with error handling
      const defaultAvailability = await AsyncStorage.getItem('defaultAvailability');

      if (defaultAvailability) {
        // Validate JSON before parsing
        try {
          const parsed = JSON.parse(defaultAvailability);

          // Validate structure
          if (typeof parsed === 'object' && parsed !== null) {
            setAvailability(parsed);
            Alert.alert('Success', 'Default availability loaded!');
          } else {
            throw new Error('Invalid data format');
          }
        } catch (parseError) {
          throw new Error('Could not parse saved data');
        }
      } else {
        Alert.alert('No Default', 'You haven\'t saved a default availability yet.');
      }
    } catch (error) {
      console.error('Load default error:', error);
      Alert.alert('Error', 'Failed to load default availability: ' + error.message);
    }
  };

  const saveAsDefault = async () => {
    try {
      // Validate data before saving
      const totalSlots = Object.values(availability).reduce(
        (sum, slots) => sum + (Array.isArray(slots) ? slots.length : 0),
        0
      );

      if (totalSlots === 0) {
        Alert.alert(
          'No Availability',
          'Please select at least one time slot before saving as default.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Save to AsyncStorage with error handling
      await AsyncStorage.setItem('defaultAvailability', JSON.stringify(availability));
      Alert.alert('Success', 'Availability saved as default!');
    } catch (error) {
      console.error('Save default error:', error);
      Alert.alert('Error', 'Failed to save default availability: ' + error.message);
    }
  };

  const clearAll = () => {
    Alert.alert(
      'Clear All',
      'Are you sure you want to clear all selected times?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: () => setAvailability({}) },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Select Your Availability</Text>
          <View style={styles.weekBanner}>
            <Text style={styles.weekLabel}>Week of {getWeekRangeString()}</Text>
          </View>
          <Text style={styles.subtitle}>Tap to select, or drag to select multiple times</Text>
        </View>

        {DAYS.map(day => {
          const daySlots = availability[day] || [];
          const selectedCount = daySlots.length;
          const availableSlots = getAvailableSlotsForDay(day);

          return (
            <View key={day} style={styles.dayContainer}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayName}>{day}</Text>
                {selectedCount > 0 && (
                  <Text style={styles.selectedCount}>
                    {selectedCount} slot{selectedCount !== 1 ? 's' : ''}
                  </Text>
                )}
              </View>
              <View style={styles.slotsContainer}>
                {availableSlots.map(time => {
                  const isSelected = daySlots.includes(time);
                  const isInDragRange = isSlotInDragRange(day, time);
                  return (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeSlot,
                        isSelected && styles.timeSlotSelected,
                        isInDragRange && styles.timeSlotDragging,
                      ]}
                      onPress={() => toggleSlot(day, time)}
                      onLongPress={() => handleDragStart(day, time)}
                      onPressOut={() => handleDragEnd(day, time)}
                      delayLongPress={100}
                    >
                      <Text
                        style={[
                          styles.timeSlotText,
                          isSelected && styles.timeSlotTextSelected,
                        ]}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={loadDefault}>
            <Text style={styles.secondaryButtonText}>Load Default</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={saveAsDefault}>
            <Text style={styles.secondaryButtonText}>Save as Default</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.clearButton} onPress={clearAll}>
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={saveAvailability}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : 'Save Availability'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  weekBanner: {
    backgroundColor: '#555555',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginTop: 10,
    marginBottom: 5,
    alignSelf: 'flex-start',
  },
  weekLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  dayContainer: {
    backgroundColor: 'white',
    marginTop: 10,
    padding: 15,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  selectedCount: {
    fontSize: 14,
    color: '#555555',
    fontWeight: '600',
  },
  slotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeSlot: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
    minWidth: 85,
    alignItems: 'center',
  },
  timeSlotSelected: {
    backgroundColor: '#555555',
    borderColor: '#555555',
  },
  timeSlotDragging: {
    backgroundColor: '#dddddd',
    borderColor: '#555555',
    borderWidth: 2,
  },
  timeSlotText: {
    fontSize: 13,
    color: '#666',
  },
  timeSlotTextSelected: {
    color: 'white',
    fontWeight: '600',
  },
  footer: {
    backgroundColor: 'white',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  secondaryButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#555555',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#555555',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#888888',
    alignItems: 'center',
  },
  clearButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#555555',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#999999',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
