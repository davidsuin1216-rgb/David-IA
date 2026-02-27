// OOP: Training Session Class
export class TrainingSession {
  constructor(day, time, location = '') {
    this.day = day;
    this.time = time;
    this.location = location;
    this.confirmedPlayers = [];
    this.createdAt = new Date();
  }

  // Getters
  getDay() {
    return this.day;
  }

  getTime() {
    return this.time;
  }

  getLocation() {
    return this.location;
  }

  getConfirmedPlayers() {
    return this.confirmedPlayers;
  }

  getCreatedAt() {
    return this.createdAt;
  }

  // Setters
  setDay(day) {
    this.day = day;
  }

  setTime(time) {
    this.time = time;
  }

  setLocation(location) {
    this.location = location;
  }

  // Add confirmed player
  addPlayer(playerId) {
    if (!this.confirmedPlayers.includes(playerId)) {
      this.confirmedPlayers.push(playerId);
    }
  }

  // Remove player
  removePlayer(playerId) {
    this.confirmedPlayers = this.confirmedPlayers.filter(id => id !== playerId);
  }

  // Get player count
  getPlayerCount() {
    return this.confirmedPlayers.length;
  }

  // Convert to plain object
  toObject() {
    return {
      day: this.day,
      time: this.time,
      location: this.location,
      confirmedPlayers: this.confirmedPlayers,
      createdAt: this.createdAt.getTime()
    };
  }

  // Create from plain object
  static fromObject(obj) {
    const session = new TrainingSession(obj.day, obj.time, obj.location);
    if (obj.confirmedPlayers) {
      session.confirmedPlayers = obj.confirmedPlayers;
    }
    if (obj.createdAt) {
      session.createdAt = new Date(obj.createdAt);
    }
    return session;
  }
}
