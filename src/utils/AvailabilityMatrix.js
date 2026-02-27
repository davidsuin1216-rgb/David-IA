import { Player } from '../models/User';

// ADT: 2D Array for Availability Heat Map
// This is the PRIMARY data structure for storing team availability
export class AvailabilityMatrix {
  constructor(days, timeSlots) {
    this.days = days;
    this.timeSlots = timeSlots;
    this.rows = timeSlots.length;
    this.cols = days.length;

    // Initialize 2D array with zeros
    this.matrix = [];
    for (let i = 0; i < this.rows; i++) {
      this.matrix[i] = [];
      for (let j = 0; j < this.cols; j++) {
        this.matrix[i][j] = {
          count: 0,
          players: [] // LinkedList of player IDs
        };
      }
    }
  }

  // Get cell value at specific row and column
  getCell(row, col) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return null;
    }
    return this.matrix[row][col];
  }

  // Set cell value
  setCell(row, col, count, players) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return false;
    }
    this.matrix[row][col] = { count, players };
    return true;
  }

  // Get cell by day and time
  getCellByDayTime(day, time) {
    const colIndex = this.days.indexOf(day);
    const rowIndex = this.timeSlots.indexOf(time);

    if (colIndex === -1 || rowIndex === -1) {
      return null;
    }

    return this.getCell(rowIndex, colIndex);
  }

  // Increment count for specific day and time
  incrementCell(day, time, playerId) {
    const colIndex = this.days.indexOf(day);
    const rowIndex = this.timeSlots.indexOf(time);

    if (colIndex === -1 || rowIndex === -1) {
      return false;
    }

    const cell = this.matrix[rowIndex][colIndex];
    cell.count++;
    if (!cell.players.includes(playerId)) {
      cell.players.push(playerId);
    }

    return true;
  }

  // Build matrix from player availability data
  buildFromPlayers(playersList) {
    // Clear matrix
    this.clear();

    // playersList is an array of Player objects
    const players = Array.isArray(playersList) ? playersList : Object.values(playersList);

    // Process each player's availability
    players.forEach(player => {
      if (player instanceof Player) {
        const availability = player.getAvailability();

        Object.keys(availability).forEach(day => {
          if (Array.isArray(availability[day])) {
            availability[day].forEach(time => {
              this.incrementCell(day, time, player.getId());
            });
          }
        });
      }
    });
  }

  // Get best time slots (highest availability)
  getBestTimeSlots(topN = 5) {
    const slots = [];

    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        const cell = this.matrix[i][j];
        if (cell.count > 0) {
          slots.push({
            day: this.days[j],
            time: this.timeSlots[i],
            count: cell.count,
            players: [...cell.players]
          });
        }
      }
    }

    // Sort by count (descending)
    slots.sort((a, b) => b.count - a.count);

    // Return top N slots
    return slots.slice(0, topN);
  }

  // Get availability for specific day
  getDayAvailability(day) {
    const colIndex = this.days.indexOf(day);
    if (colIndex === -1) {
      return [];
    }

    const daySlots = [];
    for (let i = 0; i < this.rows; i++) {
      daySlots.push({
        time: this.timeSlots[i],
        count: this.matrix[i][colIndex].count,
        players: this.matrix[i][colIndex].players
      });
    }

    return daySlots;
  }

  // Clear the matrix
  clear() {
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        this.matrix[i][j] = {
          count: 0,
          players: []
        };
      }
    }
  }

  // Get dimensions
  getRows() {
    return this.rows;
  }

  getCols() {
    return this.cols;
  }

  // Convert to simple object for display
  toHeatMapObject() {
    const heatMap = {};

    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        const key = `${this.days[j]}-${this.timeSlots[i]}`;
        heatMap[key] = this.matrix[i][j].count;
      }
    }

    return heatMap;
  }

  // Get detailed data with player info
  toDetailedObject() {
    const detailed = {};

    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        const key = `${this.days[j]}-${this.timeSlots[i]}`;
        detailed[key] = {
          count: this.matrix[i][j].count,
          players: this.matrix[i][j].players
        };
      }
    }

    return detailed;
  }
}
