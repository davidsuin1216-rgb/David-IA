import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  Platform,
} from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue, set, get, push, remove } from 'firebase/database';
import * as Notifications from 'expo-notifications';
import { TeamManager } from '../services/TeamManager';
import { Player } from '../models/User';
import { TrainingSession } from '../models/TrainingSession';
import { sendTrainingNotification } from '../utils/EmailService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIME_SLOTS = [
  '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
  '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
  '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
];

// Generate dates for the next 4 weeks
const generateUpcomingDates = () => {
  const dates = [];
  const today = new Date();
  
  for (let i = 0; i < 28; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push(date);
  }
  
  return dates;
};

// Format date for display
const formatDateDisplay = (date) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

// Format date for storage (ISO string)
const formatDateForStorage = (date) => {
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
};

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

export default function CoachDashboard({ navigation }) {
  const [userName, setUserName] = useState('');
  const [teamManager] = useState(new TeamManager()); // OOP: TeamManager instance
  const [heatMap, setHeatMap] = useState({});
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [trainings, setTrainings] = useState([]); // Multiple trainings
  const [showSetTraining, setShowSetTraining] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [upcomingDates] = useState(generateUpcomingDates());
  const [availabilityData, setAvailabilityData] = useState(null);
  const auth = getAuth();
  const db = getDatabase();

  // Rebuild heat map whenever players or availability data changes
  useEffect(() => {
    if (availabilityData && totalPlayers > 0) {
      console.log('Rebuilding heat map with', totalPlayers, 'players');
      
      // Update each player's availability in linked list
      Object.entries(availabilityData).forEach(([uid, availData]) => {
        const player = teamManager.getPlayer(uid);
        if (player) {
          // Extract only the availability days/times (not metadata)
          const availability = {};
          Object.keys(availData).forEach(key => {
            if (Array.isArray(availData[key])) {
              availability[key] = availData[key];
            }
          });
          player.setAvailability(availability);
        }
      });

      // Build heat map by traversing linked list
      const newHeatMap = teamManager.buildHeatMap();
      console.log('Built heat map:', newHeatMap);

      // Convert to simple count format
      const simpleHeatMap = {};
      Object.keys(newHeatMap).forEach(key => {
        simpleHeatMap[key] = newHeatMap[key].count;
      });

      setHeatMap(simpleHeatMap);
    }
  }, [availabilityData, totalPlayers]);

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      setUserName(user.displayName || 'Coach');
    }

    // Load players into Linked List (PRIMARY ADT)
    const usersRef = ref(db, 'users');
    onValue(usersRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Users data from Firebase:', data);
      if (data) {
        // Clear previous players in linked list
        teamManager.clearPlayers();

        // Add players to Linked List (ADT operation)
        Object.entries(data).forEach(([uid, userData]) => {
          if (userData.role === 'player') {
            const player = new Player(uid, userData.name, userData.email);
            teamManager.addPlayer(player); // Adds to linked list
            console.log('Added player:', userData.name, uid);
          }
        });

        console.log('Total players loaded:', teamManager.getPlayerCount());
        setTotalPlayers(teamManager.getPlayerCount());
      } else {
        console.log('No users data received - check Firebase rules');
      }
    }, (error) => {
      console.log('Error reading users:', error.message);
    });    // Load availability data
    const availabilityRef = ref(db, 'availability');
    onValue(availabilityRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Availability data from Firebase:', data);

      if (data) {
        setAvailabilityData(data);
      }
    });

    // Get trainings (multiple)
    const trainingRef = ref(db, 'trainings');
    onValue(trainingRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Trainings data from Firebase:', data);
      if (data) {
        // Convert to array and sort by date
        const trainingsList = Object.entries(data).map(([id, training]) => ({
          id,
          ...training
        })).sort((a, b) => new Date(a.date) - new Date(b.date));
        
        console.log('Trainings list:', trainingsList);
        
        // Filter to only show upcoming trainings (including today)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcomingTrainings = trainingsList.filter(t => {
          const trainingDate = parseStoredDate(t.date);
          if (!trainingDate) return true; // Show if date parsing fails
          return trainingDate >= today;
        });
        
        console.log('Upcoming trainings:', upcomingTrainings);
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

  const getHeatColor = (count) => {
    if (count === 0 || !count) return '#e0e0e0'; // Grey for no players
    const percentage = totalPlayers > 0 ? count / totalPlayers : 0;
    // Green gradient - darker green = more players
    if (percentage >= 0.8) return '#1b5e20'; // Dark green
    if (percentage >= 0.6) return '#2e7d32'; // Medium-dark green
    if (percentage >= 0.4) return '#43a047'; // Medium green
    if (percentage >= 0.2) return '#66bb6a'; // Light green
    return '#a5d6a7'; // Very light green (at least 1 player)
  };

  const [selectedCell, setSelectedCell] = useState(null);

  const handleCellPress = (day, time, count) => {
    if (selectedCell === `${day}-${time}`) {
      setSelectedCell(null); // Toggle off
    } else {
      setSelectedCell(`${day}-${time}`);
      // Show alert with player count
      Alert.alert(
        `${day} at ${time}`,
        `${count} player${count !== 1 ? 's' : ''} available`,
        [{ text: 'OK', onPress: () => setSelectedCell(null) }]
      );
    }
  };

  const saveTraining = async () => {
    if (!selectedDate || !selectedTime) {
      Alert.alert('Error', 'Please select both date and time');
      return;
    }

    try {
      const dateString = formatDateForStorage(selectedDate);
      const dayName = selectedDate.toLocaleDateString('en-US', { weekday: 'long' });
      
      // Create TrainingSession object (OOP)
      const session = new TrainingSession(
        dayName,
        selectedTime,
        ''
      );

      // Save to Firebase under trainings collection
      const trainingsRef = ref(db, 'trainings');
      await push(trainingsRef, {
        date: dateString,
        day: dayName,
        time: selectedTime,
        createdAt: new Date().toISOString(),
      });

      // Send notifications to all players
      await sendNotificationsToPlayers(session, formatFullDate(dateString));

      Alert.alert('Success', 'Training scheduled and players will be notified!');
      setShowSetTraining(false);
      setSelectedDate(null);
      setSelectedTime('');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const deleteTraining = async (trainingId) => {
    Alert.alert(
      'Delete Training',
      'Are you sure you want to delete this training session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await remove(ref(db, `trainings/${trainingId}`));
              Alert.alert('Success', 'Training deleted');
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const sendNotificationsToPlayers = async (session, fullDate) => {
    try {
      // Get all player emails from database
      const usersRef = ref(db, 'users');
      const snapshot = await get(usersRef);

      const usersData = snapshot.val();
      if (!usersData) return;

      const message = `🏆 Training Scheduled!\n${fullDate} at ${session.time}`;
      const title = '⚽ Soccer Practice Confirmed';
      const playerEmails = [];

      // Send local notifications to all users currently using the app
      Object.entries(usersData).forEach(([uid, userData]) => {
        if (userData.role === 'player') {
          // Send local notification (visible in app)
          Notifications.scheduleNotificationAsync({
            content: {
              title: title,
              body: message,
              data: { session: JSON.stringify(session.toObject()) },
            },
            trigger: null, // Send immediately
          });

          // Collect email addresses for email notifications
          if (userData.email) {
            playerEmails.push(userData.email);
          }
        }
      });

      // Send email notifications via Resend
      if (playerEmails.length > 0) {
        try {
          await sendTrainingNotification(playerEmails, fullDate, session.time);
          console.log(`✅ Emails queued for ${playerEmails.length} players`);
        } catch (emailError) {
          // Email service is optional - log but don't fail
          console.log('⚠️ Email notification failed (optional):', emailError.message);
        }
      }

      console.log('✅ Notifications and emails sent to all players');
    } catch (error) {
      console.log('Error sending notifications:', error);
      // Don't throw error as notifications are optional
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.greeting}>Coach Dashboard</Text>

        {/* Scheduled Trainings Card */}
        <View style={styles.trainingCard}>
          <View style={styles.trainingHeader}>
            <Text style={styles.trainingTitle}>📅 Scheduled Trainings</Text>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setShowSetTraining(!showSetTraining)}
            >
              <Text style={styles.editButtonText}>
                {showSetTraining ? 'Cancel' : '+ Add Training'}
              </Text>
            </TouchableOpacity>
          </View>

          {showSetTraining && (
            <View style={styles.setTrainingForm}>
              {/* Date Picker Button */}
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.pickerButtonText}>
                  {selectedDate ? formatDateDisplay(selectedDate) : 'Select Date'}
                </Text>
              </TouchableOpacity>

              {/* Time Picker Button */}
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowTimePicker(true)}
              >
                <Text style={styles.pickerButtonText}>
                  {selectedTime || 'Select Time'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.saveButton, (!selectedDate || !selectedTime) && styles.saveButtonDisabled]} 
                onPress={saveTraining}
                disabled={!selectedDate || !selectedTime}
              >
                <Text style={styles.saveButtonText}>Save & Notify Players</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* List of scheduled trainings */}
          {trainings.length > 0 ? (
            <View style={styles.trainingsList}>
              {trainings.map((training, index) => (
                <View key={training.id} style={styles.trainingItem}>
                  <View style={styles.trainingItemInfo}>
                    <Text style={styles.trainingItemDate}>
                      {formatFullDate(training.date)}
                    </Text>
                    <Text style={styles.trainingItemTime}>{training.time}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteTraining(training.id)}
                  >
                    <Text style={styles.deleteButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            !showSetTraining && (
              <Text style={styles.noTraining}>No trainings scheduled yet</Text>
            )
          )}
        </View>

        {/* Date Picker Modal */}
        <Modal
          visible={showDatePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Date</Text>
              <ScrollView style={styles.pickerList}>
                {upcomingDates.map((date, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.pickerOption,
                      selectedDate && formatDateForStorage(selectedDate) === formatDateForStorage(date) && styles.pickerOptionSelected
                    ]}
                    onPress={() => {
                      setSelectedDate(date);
                      setShowDatePicker(false);
                    }}
                  >
                    <Text style={[
                      styles.pickerOptionText,
                      selectedDate && formatDateForStorage(selectedDate) === formatDateForStorage(date) && styles.pickerOptionTextSelected
                    ]}>
                      {formatDateDisplay(date)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Time Picker Modal */}
        <Modal
          visible={showTimePicker}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowTimePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Time</Text>
              <ScrollView style={styles.pickerList}>
                {TIME_SLOTS.map((time, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.pickerOption,
                      selectedTime === time && styles.pickerOptionSelected
                    ]}
                    onPress={() => {
                      setSelectedTime(time);
                      setShowTimePicker(false);
                    }}
                  >
                    <Text style={[
                      styles.pickerOptionText,
                      selectedTime === time && styles.pickerOptionTextSelected
                    ]}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowTimePicker(false)}
              >
                <Text style={styles.modalCloseText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Heat Map */}
        <View style={styles.heatMapCard}>
          <Text style={styles.heatMapTitle}>Team Availability Heat Map</Text>
          <Text style={styles.heatMapWeek}>For Next Week's Availability</Text>
          <Text style={styles.heatMapSubtitle}>
            Greener = More players available ({totalPlayers} total players)
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View>
              {/* Header Row */}
              <View style={styles.row}>
                <View style={[styles.cell, styles.headerCell]}>
                  <Text style={styles.headerText}>Time</Text>
                </View>
                {DAYS.map(day => (
                  <View key={day} style={[styles.cell, styles.headerCell]}>
                    <Text style={styles.headerText}>{day.slice(0, 3)}</Text>
                  </View>
                ))}
              </View>

              {/* Time Slots */}
              {TIME_SLOTS.map(time => (
                <View key={time} style={styles.row}>
                  <View style={[styles.cell, styles.timeCell]}>
                    <Text style={styles.timeText}>{time}</Text>
                  </View>
                  {DAYS.map(day => {
                    const key = `${day}-${time}`;
                    const count = heatMap[key] || 0;
                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.cell,
                          styles.heatCell,
                          { backgroundColor: getHeatColor(count) }
                        ]}
                        onPress={() => handleCellPress(day, time, count)}
                        activeOpacity={0.7}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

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
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  trainingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  trainingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  editButton: {
    backgroundColor: '#555555',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  setTrainingForm: {
    marginTop: 10,
  },
  pickerButton: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  saveButton: {
    backgroundColor: '#555555',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  saveButtonDisabled: {
    backgroundColor: '#aaaaaa',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  trainingsList: {
    marginTop: 10,
  },
  trainingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  trainingItemInfo: {
    flex: 1,
  },
  trainingItemDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  trainingItemTime: {
    fontSize: 14,
    color: '#666',
  },
  deleteButton: {
    backgroundColor: '#ff6b6b',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '85%',
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 15,
  },
  pickerList: {
    maxHeight: 300,
  },
  pickerOption: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  pickerOptionSelected: {
    backgroundColor: '#e8f5e9',
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  pickerOptionTextSelected: {
    color: '#2e7d32',
    fontWeight: 'bold',
  },
  modalCloseButton: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  currentTraining: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  currentDay: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#555555',
    marginBottom: 5,
  },
  currentTime: {
    fontSize: 20,
    color: '#666',
    marginBottom: 5,
  },
  currentLocation: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
  },
  noTraining: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
    paddingVertical: 15,
  },
  heatMapCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  heatMapTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  heatMapWeek: {
    fontSize: 14,
    color: '#555555',
    fontWeight: '600',
    marginBottom: 5,
  },
  heatMapSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: 55,
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#ddd',
  },
  headerCell: {
    backgroundColor: '#555555',
  },
  headerText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 11,
  },
  timeCell: {
    backgroundColor: '#f0f0f0',
    width: 55,
  },
  timeText: {
    fontSize: 10,
    color: '#333',
    fontWeight: '600',
  },
  heatCell: {
    width: 55,
  },
  countText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  countTextWhite: {
    color: 'white',
  },
  logoutButton: {
    backgroundColor: '#888888',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  logoutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
