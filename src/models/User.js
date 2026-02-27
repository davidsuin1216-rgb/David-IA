// OOP: Player Class
export class Player {
  constructor(id, name, email) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.availability = {}; // Stores availability data
    this.hasSubmitted = false;
  }

  // Getters
  getId() {
    return this.id;
  }

  getName() {
    return this.name;
  }

  getEmail() {
    return this.email;
  }

  getAvailability() {
    return this.availability;
  }

  hasSubmittedAvailability() {
    return this.hasSubmitted;
  }

  // Setters
  setName(name) {
    this.name = name;
  }

  setEmail(email) {
    this.email = email;
  }

  setAvailability(availability) {
    this.availability = availability;
    this.hasSubmitted = true;
  }

  // Check if player is available on specific day and time
  isAvailableAt(day, time) {
    if (!this.availability[day]) {
      return false;
    }
    return this.availability[day].includes(time);
  }

  // Get all available time slots
  getAllAvailableSlots() {
    const slots = [];
    Object.keys(this.availability).forEach(day => {
      if (Array.isArray(this.availability[day])) {
        this.availability[day].forEach(time => {
          slots.push({ day, time });
        });
      }
    });
    return slots;
  }

  // Clear availability
  clearAvailability() {
    this.availability = {};
    this.hasSubmitted = false;
  }

  // Convert to plain object for storage
  toObject() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      availability: this.availability,
      hasSubmitted: this.hasSubmitted
    };
  }

  // Create Player from plain object
  static fromObject(obj) {
    const player = new Player(obj.id, obj.name, obj.email);
    if (obj.availability) {
      player.setAvailability(obj.availability);
    }
    return player;
  }
}

// OOP: Coach Class (extends similar functionality)
export class Coach {
  constructor(id, name, email) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.role = 'coach';
  }

  getId() {
    return this.id;
  }

  getName() {
    return this.name;
  }

  getEmail() {
    return this.email;
  }

  getRole() {
    return this.role;
  }

  setName(name) {
    this.name = name;
  }

  setEmail(email) {
    this.email = email;
  }

  toObject() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role
    };
  }

  static fromObject(obj) {
    return new Coach(obj.id, obj.name, obj.email);
  }
}
