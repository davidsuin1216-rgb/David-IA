import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { getDatabase, ref, onValue } from 'firebase/database';

export default function ViewAvailability() {
  const [availability, setAvailability] = useState({});
  const [aggregated, setAggregated] = useState({});
  const [bestSlots, setBestSlots] = useState([]);
  const db = getDatabase();

  useEffect(() => {
    const availabilityRef = ref(db, 'availability');
    const unsubscribe = onValue(availabilityRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setAvailability(data);
        aggregateAvailability(data);
      }
    });

    return () => unsubscribe();
  }, []);

  const aggregateAvailability = (data) => {
    const aggregated = {};
    const playersBySlot = {};

    // Count availability for each day/time slot
    Object.entries(data).forEach(([userId, userAvailability]) => {
      const userName = userAvailability.userName || 'Unknown Player';

      Object.entries(userAvailability).forEach(([day, times]) => {
        if (Array.isArray(times)) {
          times.forEach(time => {
            const slotKey = `${day}-${time}`;

            if (!aggregated[slotKey]) {
              aggregated[slotKey] = {
                day,
                time,
                count: 0,
                players: [],
              };
            }

            aggregated[slotKey].count++;
            aggregated[slotKey].players.push(userName);
          });
        }
      });
    });

    setAggregated(aggregated);

    // Find best slots (top 5 with most players)
    const sortedSlots = Object.values(aggregated)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    setBestSlots(sortedSlots);
  };

  const totalPlayers = Object.keys(availability).length;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Team Overview</Text>
          <Text style={styles.summaryText}>
            Total Players: {totalPlayers}
          </Text>
          <Text style={styles.summaryText}>
            Submissions: {Object.keys(availability).length}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🏆 Best Time Slots</Text>
          <Text style={styles.cardSubtitle}>
            Times with most player availability
          </Text>

          {bestSlots.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                No availability data yet. Players need to submit their schedules.
              </Text>
            </View>
          ) : (
            bestSlots.map((slot, index) => (
              <View key={slot.day + slot.time} style={styles.slotCard}>
                <View style={styles.slotHeader}>
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.slotInfo}>
                    <Text style={styles.slotDay}>{slot.day}</Text>
                    <Text style={styles.slotTime}>{slot.time}</Text>
                  </View>
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>{slot.count}</Text>
                    <Text style={styles.countLabel}>players</Text>
                  </View>
                </View>

                <View style={styles.playersContainer}>
                  <Text style={styles.playersLabel}>Available Players:</Text>
                  <View style={styles.playersList}>
                    {slot.players.map((player, idx) => (
                      <View key={idx} style={styles.playerChip}>
                        <Text style={styles.playerName}>{player}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>💡 Recommendation</Text>
          {bestSlots.length > 0 ? (
            <View style={styles.recommendationBox}>
              <Text style={styles.recommendationText}>
                The best practice time based on team availability is:
              </Text>
              <Text style={styles.recommendationTime}>
                {bestSlots[0].day} at {bestSlots[0].time}
              </Text>
              <Text style={styles.recommendationDetail}>
                {bestSlots[0].count} out of {totalPlayers} players available
                ({Math.round((bestSlots[0].count / totalPlayers) * 100)}%)
              </Text>
            </View>
          ) : (
            <Text style={styles.emptyText}>
              Waiting for player submissions...
            </Text>
          )}
        </View>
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
  summaryCard: {
    backgroundColor: '#555555',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  summaryText: {
    fontSize: 16,
    color: '#ddd',
    marginBottom: 5,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  slotCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#555555',
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#555555',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  rankText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  slotInfo: {
    flex: 1,
  },
  slotDay: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  slotTime: {
    fontSize: 16,
    color: '#666',
  },
  countBadge: {
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  countText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#555555',
  },
  countLabel: {
    fontSize: 12,
    color: '#666',
  },
  playersContainer: {
    marginTop: 10,
  },
  playersLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  playersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  playerChip: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#555555',
  },
  playerName: {
    fontSize: 13,
    color: '#555555',
  },
  recommendationBox: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#555555',
  },
  recommendationText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  recommendationTime: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#555555',
    marginBottom: 8,
  },
  recommendationDetail: {
    fontSize: 14,
    color: '#666',
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
