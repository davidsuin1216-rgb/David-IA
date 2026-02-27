import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, onAuthStateChanged, getAuth } from 'firebase/auth';
import { getDatabase, ref, get } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, ActivityIndicator } from 'react-native';
import * as Notifications from 'expo-notifications';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import PlayerDashboard from './src/screens/PlayerDashboard';
import CoachDashboard from './src/screens/CoachDashboard';
import SubmitAvailability from './src/screens/SubmitAvailability';
import ViewAvailability from './src/screens/ViewAvailability';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDU3mdBioJyNrpy888bDP4mT2T1gqAsYoo",
  authDomain: "davidia-e61cf.firebaseapp.com",
  databaseURL: "https://davidia-e61cf-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "davidia-e61cf",
  storageBucket: "davidia-e61cf.firebasestorage.app",
  messagingSenderId: "1053454643805",
  appId: "1:1053454643805:web:d62eb3b7f71b0ed3bd53b4",
  measurementId: "G-0GF9VVPYMY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  // Auth already initialized
  auth = getAuth(app);
}

console.log('Firebase initialized');
const Stack = createStackNavigator();

// Set up notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const db = getDatabase();

  useEffect(() => {
    console.log('Auth state listener setting up');
    
    // Timeout fallback - if loading takes more than 10 seconds, stop loading
    const timeout = setTimeout(() => {
      console.log('Loading timeout - forcing completion');
      if (loading) {
        setLoading(false);
      }
    }, 10000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('Auth state changed, user:', user?.email || 'not logged in');
      setUser(user);

      if (user) {
        // Get user role from database (one-time fetch)
        try {
          const userRef = ref(db, 'users/' + user.uid);
          const snapshot = await get(userRef);
          console.log('User role retrieved');
          const data = snapshot.val();
          console.log('User data from Firebase:', data);
          if (data) {
            const role = data.role || 'player';
            console.log('Setting role to:', role);
            setUserRole(role);
          } else {
            console.log('No user data found, defaulting to player');
            setUserRole('player');
          }
        } catch (error) {
          console.log('Error getting user role:', error);
          setUserRole('player'); // Default to player
        }
        clearTimeout(timeout);
        setLoading(false);
      } else {
        console.log('No user logged in');
        setUserRole(null);
        clearTimeout(timeout);
        setLoading(false);
      }
    }, (error) => {
      console.log('Auth state listener error:', error);
      clearTimeout(timeout);
      setLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#555555" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#555555',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {!user ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: 'Soccer Team Login' }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: 'Create Account' }}
            />
          </>
        ) : (
          <>
            {console.log('Current userRole:', userRole)}
            {userRole === 'coach' ? (
              <>
                <Stack.Screen
                  name="CoachDashboard"
                  component={CoachDashboard}
                  options={{ title: 'Coach Dashboard' }}
                />
              </>
            ) : (
              <>
                <Stack.Screen
                  name="PlayerDashboard"
                  component={PlayerDashboard}
                  options={{ title: 'Player Dashboard' }}
                />
                <Stack.Screen
                  name="SubmitAvailability"
                  component={SubmitAvailability}
                  options={{ title: 'Submit Availability' }}
                />
              </>
            )}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
