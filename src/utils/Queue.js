// ADT: Queue for managing reminder notifications
export class Queue {
  constructor() {
    this.items = [];
    this.front = 0;
    this.rear = 0;
  }

  // Enqueue - add item to rear of queue
  enqueue(item) {
    this.items[this.rear] = item;
    this.rear++;
  }

  // Dequeue - remove item from front of queue
  dequeue() {
    if (this.isEmpty()) {
      return null;
    }

    const item = this.items[this.front];
    delete this.items[this.front];
    this.front++;

    // Reset queue when empty to save memory
    if (this.front === this.rear) {
      this.front = 0;
      this.rear = 0;
      this.items = [];
    }

    return item;
  }

  // Peek at front item without removing
  peek() {
    if (this.isEmpty()) {
      return null;
    }
    return this.items[this.front];
  }

  // Check if queue is empty
  isEmpty() {
    return this.rear === this.front;
  }

  // Get size of queue
  size() {
    return this.rear - this.front;
  }

  // Clear the queue
  clear() {
    this.items = [];
    this.front = 0;
    this.rear = 0;
  }

  // Get all items as array
  toArray() {
    const result = [];
    for (let i = this.front; i < this.rear; i++) {
      if (this.items[i] !== undefined) {
        result.push(this.items[i]);
      }
    }
    return result;
  }
}

// Priority Queue for managing reminders with priority
export class PriorityQueue extends Queue {
  constructor() {
    super();
  }

  // Enqueue with priority (lower number = higher priority)
  enqueue(item, priority = 0) {
    const queueItem = { item, priority };

    if (this.isEmpty()) {
      super.enqueue(queueItem);
      return;
    }

    let added = false;
    const tempArray = [];

    while (!this.isEmpty()) {
      const current = super.dequeue();

      if (!added && priority < current.priority) {
        tempArray.push(queueItem);
        added = true;
      }
      tempArray.push(current);
    }

    if (!added) {
      tempArray.push(queueItem);
    }

    // Re-add items to queue
    tempArray.forEach(qi => super.enqueue(qi));
  }

  // Dequeue returns only the item, not the priority wrapper
  dequeue() {
    const queueItem = super.dequeue();
    return queueItem ? queueItem.item : null;
  }

  // Peek returns only the item
  peek() {
    const queueItem = super.peek();
    return queueItem ? queueItem.item : null;
  }
}
