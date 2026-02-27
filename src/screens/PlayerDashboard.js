import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue } from 'firebase/database';

// Parse stored date
const parseStoredDate = (dateString) => {
  if (!dateString) return null;
  const date = new Date(dateString + 'T00:00:00');
  return date;
};

// Format full date for display
const formatFullDate = (dateString) => {
  if (!dateString) return '';
  const date = parseStoredDate(dateString);
  if (!date || isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-US', { 
    weekday: 'long',
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });
};

export default function PlayerDashboard({ navigation }) {
  const [userName, setUserName] = useState('');
  const [trainings, setTrainings] = useState([]);
  const auth = getAuth();
  const db = getDatabase();

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      setUserName(user.displayName || 'Player');
    }

    // Listen for trainings (multiple)
    const trainingRef = ref(db, 'trainings');
    onValue(trainingRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert to array and sort by date
        const trainingsList = Object.entries(data).map(([id, training]) => ({
          id,
          ...training
        })).sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Filter to only show upcoming trainings
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcomingTrainings = trainingsList.filter(t => {
          const trainingDate = parseStoredDate(t.date);
          return trainingDate >= today;
        });
        
        setTrainings(upcomingTrainings);
      } else {
        setTrainings([]);
      }
    });
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await signOut(auth);
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.greeting}>Welcome, {userName}! ⚽</Text>

        {/* Scheduled Trainings Card */}
        <View style={styles.trainingCard}>
          <Text style={styles.trainingTitle}>📅 Scheduled Trainings</Text>
          {trainings.length > 0 ? (
            <View style={styles.trainingsList}>
              {trainings.map((training, index) => (
                <View key={training.id} style={styles.trainingItem}>
                  <Text style={styles.trainingDate}>
                    {formatFullDate(training.date)}
                  </Text>
                  <Text style={styles.trainingTime}>{training.time}</Text>
                  {index === 0 && (
                    <View style={styles.nextBadge}>
                      <Text style={styles.nextBadgeText}>Next</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.noTraining}>No trainings scheduled yet</Text>
          )}
        </View>

        {/* Submit Availability Button */}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={() => navigation.navigate('SubmitAvailability')}
        >
          <View style={styles.submitTextContainer}>
            <Text style={styles.submitButtonText}>Submit Your Availability</Text>
            <Text style={styles.submitButtonSubtext}>
              Let the coach know when you're free
            </Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  trainingCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 25,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#ddd',
    borderLeftWidth: 4,
    borderLeftColor: '#555555',
  },
  trainingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  trainingsList: {
    marginTop: 5,
  },
  trainingItem: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
    position: 'relative',
  },
  trainingDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  trainingTime: {
    fontSize: 14,
    color: '#666',
  },
  nextBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#2e7d32',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  nextBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  noTraining: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#555555',
    padding: 20,
    borderRadius: 8,
    marginBottom: 20,
  },
  submitIcon: {
    fontSize: 36,
    marginRight: 15,
  },
  submitTextContainer: {
    flex: 1,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  submitButtonSubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 3,
  },
  arrow: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#888888',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
