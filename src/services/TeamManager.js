import { Player } from '../models/User';
import { TrainingSession } from '../models/TrainingSession';
import { LinkedList } from '../utils/LinkedList';

// OOP: Team Manager - manages all players using Linked List ADT as PRIMARY data structure
export class TeamManager {
  constructor() {
    // PRIMARY ADT: Linked List to store all players
    this.players = new LinkedList();
    this.coach = null;
    this.nextTraining = null;

    // Days and time slots for calculations
    this.days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    this.timeSlots = [
      '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
      '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
      '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
    ];
  }

  // Add player to linked list (ADT operation)
  addPlayer(player) {
    if (player instanceof Player) {
      this.players.add(player);
      return true;
    }
    return false;
  }

  // Get player by ID using linked list traversal
  getPlayer(playerId) {
    return this.players.find(playerId);
  }

  // Get all players from linked list
  getAllPlayers() {
    return this.players.toArray();
  }

  // Get total player count from linked list
  getPlayerCount() {
    return this.players.getSize();
  }

  // Clear the linked list
  clearPlayers() {
    this.players.clear();
  }

  // Set coach
  setCoach(coach) {
    this.coach = coach;
    return true;
  }

  // Get coach
  getCoach() {
    return this.coach;
  }

  // Update player availability in linked list
  updatePlayerAvailability(playerId, availability) {
    const player = this.players.find(playerId);
    if (player) {
      player.setAvailability(availability);
      return true;
    }
    return false;
  }

  // Build heat map by traversing linked list
  buildHeatMap() {
    const heatMap = {};
    let current = this.players.head; // Start from head of linked list

    // Traverse linked list
    while (current !== null) {
      const player = current.getData();
      const availability = player.getAvailability();

      // Process each player's availability
      Object.keys(availability).forEach(day => {
        if (Array.isArray(availability[day])) {
          availability[day].forEach(time => {
            const key = `${day}-${time}`;
            if (!heatMap[key]) {
              heatMap[key] = { count: 0, players: [] };
            }
            heatMap[key].count++;
            heatMap[key].players.push(player.getName());
          });
        }
      });

      current = current.getNext(); // Move to next node
    }

    return heatMap;
  }

  // Get best time slots by analyzing linked list data
  getBestTimeSlots(topN = 5) {
    const heatMap = this.buildHeatMap();
    const slots = [];

    Object.keys(heatMap).forEach(key => {
      const [day, time] = key.split('-');
      slots.push({
        day,
        time,
        count: heatMap[key].count,
        players: heatMap[key].players
      });
    });

    // Sort by count (descending)
    slots.sort((a, b) => b.count - a.count);

    return slots.slice(0, topN);
  }

  // Get players who haven't submitted - traverse linked list
  getPlayersWithoutAvailability() {
    const playersWithoutSubmission = [];
    let current = this.players.head;

    while (current !== null) {
      const player = current.getData();
      if (!player.hasSubmittedAvailability()) {
        playersWithoutSubmission.push(player);
      }
      current = current.getNext();
    }

    return playersWithoutSubmission;
  }

  // Set next training session
  setNextTraining(trainingSession) {
    if (trainingSession instanceof TrainingSession) {
      this.nextTraining = trainingSession;
      return true;
    }
    return false;
  }

  // Get next training session
  getNextTraining() {
    return this.nextTraining;
  }

  // Get players available for specific time slot
  getAvailablePlayersAt(day, time) {
    const availablePlayers = [];
    let current = this.players.head;

    // Traverse linked list to find available players
    while (current !== null) {
      const player = current.getData();
      if (player.isAvailableAt(day, time)) {
        availablePlayers.push(player);
      }
      current = current.getNext();
    }

    return availablePlayers;
  }

  // Get submission rate by traversing linked list
  getSubmissionRate() {
    const total = this.players.getSize();
    if (total === 0) return 0;

    let submitted = 0;
    let current = this.players.head;

    while (current !== null) {
      const player = current.getData();
      if (player.hasSubmittedAvailability()) {
        submitted++;
      }
      current = current.getNext();
    }

    return (submitted / total) * 100;
  }

  // Get the linked list (for demonstration purposes)
  getPlayersList() {
    return this.players;
  }

  // Clear all data
  clear() {
    this.players.clear();
    this.coach = null;
    this.nextTraining = null;
  }
}