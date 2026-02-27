/**
 * LinkedList.js
 * ============================================
 * PRIMARY ABSTRACT DATA TYPE (ADT) Implementation
 * 
 * Purpose:
 * This file implements a custom Linked List data structure using Object-Oriented Programming (OOP).
 * A linked list is a dynamic data structure where elements (nodes) are connected via pointers,
 * allowing efficient insertion and deletion operations.
 * 
 * Components:
 * 1. Node class - Represents individual elements in the list
 * 2. LinkedList class - Manages the collection of nodes with various operations
 * 
 * Used in: TeamManager service to store and manage Player objects dynamically
 * 
 * ADT Operations Complexity:
 * - add(data): O(n) - Must traverse to end
 * - get(index): O(n) - Sequential search
 * - find(playerId): O(n) - Linear search through nodes
 * - remove(index): O(n) - Must find then delete
 * - getSize(): O(1) - Stored as instance variable
 * ============================================
 */

/**
 * Node Class
 * ============================================
 * Represents a single node in the linked list.
 * Each node contains:
 * - data: The actual value stored (e.g., Player object)
 * - next: Pointer reference to the next node in the list
 * 
 * OOP Principles Applied:
 * - Encapsulation: Private data members with public getters/setters
 * - Information Hiding: Internal pointer manipulation hidden from outside
 */
export class Node {
  /**
   * Constructor: Initialize a new node
   * @param {*} data - The data to store in this node (can be any type)
   * 
   * Algorithm:
   * 1. Store the provided data in the node
   * 2. Initialize next pointer to null (indicating no successor yet)
   */
  constructor(data) {
    this.data = data;     // Store the actual payload
    this.next = null;     // Pointer to next node (initially empty)
  }

  /**
   * Getter: Retrieve the data stored in this node
   * @returns {*} The data payload
   * 
   * Purpose: Encapsulation - Provide controlled access to internal data
   */
  getData() {
    return this.data;
  }

  /**
   * Setter: Update the data stored in this node
   * @param {*} newData - The new data to store
   * 
   * Purpose: Encapsulation - Allow modification through controlled interface
   */
  setData(data) {
    this.data = data;
  }

  /**
   * Getter: Get reference to the next node
   * @returns {Node|null} The next node in the list, or null if this is the last node
   * 
   * Purpose: Enable traversal through the linked list
   */
  getNext() {
    return this.next;
  }

  /**
   * Setter: Set the next node pointer
   * @param {Node|null} nextNode - The node that should come after this one
   * 
   * Purpose: Link nodes together to form the list structure
   */
  setNext(node) {
    this.next = node;
  }
}

/**
 * LinkedList Class
 * ============================================
 * Manages a collection of nodes forming a singly-linked list.
 * 
 * Structure:
 * head -> [Node1] -> [Node2] -> [Node3] -> null
 * 
 * Properties:
 * - head: Pointer to the first node (null if empty)
 * - size: Current number of nodes in the list
 * 
 * OOP Principles:
 * - Abstraction: Hides complex pointer manipulation behind simple methods
 * - Encapsulation: Internal structure hidden, accessed only through public methods
 */
export class LinkedList {
  /**
   * Constructor: Initialize an empty linked list
   * 
   * Algorithm:
   * 1. Set head pointer to null (empty list)
   * 2. Initialize size counter to 0
   */
  constructor() {
    this.head = null;    // Start of the list (empty initially)
    this.size = 0;       // Track number of elements for O(1) size queries
  }

  /**
   * Add Method: Append a new element to the end of the list
   * @param {*} data - The data to add (typically a Player object)
   * 
   * Algorithm (Pseudocode):
   * ----------------------
   * 1. CREATE newNode with provided data
   * 2. IF list is empty (head == null):
   *      a. SET head = newNode
   * 3. ELSE:
   *      a. SET current = head
   *      b. WHILE current.next != null:
   *           i. SET current = current.next
   *      c. SET current.next = newNode
   * 4. INCREMENT size by 1
   * ----------------------
   * 
   * Time Complexity: O(n) - Must traverse entire list to find end
   * Space Complexity: O(1) - Only creates one new node
   */
  add(data) {
    const newNode = new Node(data);  // Create new node

    if (this.head === null) {
      // Case 1: Empty list - new node becomes head
      this.head = newNode;
    } else {
      // Case 2: Traverse to end and append
      let current = this.head;

      // Traverse to last node (where next is null)
      while (current.getNext() !== null) {
        current = current.getNext();
      }

      // Link the last node to our new node
      current.setNext(newNode);
    }

    this.size++;  // Increment size counter
  }

  /**
   * Get Method: Retrieve element at specific index
   * @param {number} index - Zero-based position in the list
   * @returns {*|null} The data at that position, or null if index invalid
   * 
   * Algorithm (Pseudocode):
   * ----------------------
   * 1. IF index < 0 OR index >= size:
   *      RETURN null (invalid index)
   * 2. SET current = head
   * 3. SET count = 0
   * 4. WHILE count < index:
   *      a. SET current = current.next
   *      b. INCREMENT count
   * 5. RETURN current.data
   * ----------------------
   * 
   * Time Complexity: O(n) - May need to traverse entire list
   * Example: get(2) returns third element
   */
  get(index) {
    // Validate index bounds
    if (index < 0 || index >= this.size) {
      return null;  // Out of bounds
    }

    let current = this.head;
    let count = 0;

    // Traverse to the specified index
    while (count < index) {
      current = current.getNext();
      count++;
    }

    return current.getData();  // Return the data at this position
  }

  /**
   * Remove Method: Delete element at specific index
   * @param {number} index - Zero-based position to remove
   * @returns {*|null} The removed data, or null if invalid index
   * 
   * Algorithm (Pseudocode):
   * ----------------------
   * 1. IF index < 0 OR index >= size:
   *      RETURN null (invalid)
   * 2. SET current = head
   * 3. IF index == 0:
   *      a. SET head = head.next (remove first element)
   *      b. DECREMENT size
   *      c. RETURN removed data
   * 4. ELSE:
   *      a. SET previous = null
   *      b. SET count = 0
   *      c. WHILE count < index:
   *           i. SET previous = current
   *           ii. SET current = current.next
   *           iii. INCREMENT count
   *      d. SET previous.next = current.next (bypass removed node)
   *      e. DECREMENT size
   *      f. RETURN removed data
   * ----------------------
   * 
   * Time Complexity: O(n) - Must traverse to position
   * Note: This breaks the link, allowing garbage collection of the removed node
   */
  remove(index) {
    // Validate index
    if (index < 0 || index >= this.size) {
      return null;  // Can't remove invalid index
    }

    let current = this.head;

    if (index === 0) {
      // Special case: Removing head node
      this.head = current.getNext();  // New head is second node
      this.size--;
      return current.getData();
    }

    // Traverse to node BEFORE the one to remove
    let previous = null;
    let count = 0;

    while (count < index) {
      previous = current;
      current = current.getNext();
      count++;
    }

    // Bypass the node to remove (current.next becomes previous.next)
    previous.setNext(current.getNext());
    this.size--;
    return current.getData();
  }

  /**
   * ToArray Method: Convert linked list to standard JavaScript array
   * @returns {Array} Array containing all elements in order
   * 
   * Algorithm (Pseudocode):
   * ----------------------
   * 1. CREATE empty result array
   * 2. SET current = head
   * 3. WHILE current != null:
   *      a. APPEND current.data to result
   *      b. SET current = current.next
   * 4. RETURN result array
   * ----------------------
   * 
   * Time Complexity: O(n) - Must visit every node
   * Space Complexity: O(n) - Creates new array with n elements
   * 
   * Purpose: Provides compatibility with array-based operations
   */
  toArray() {
    const array = [];
    let current = this.head;

    // Traverse and collect all data
    while (current !== null) {
      array.push(current.getData());
      current = current.getNext();
    }

    return array;
  }

  /**
   * GetSize Method: Return current number of elements
   * @returns {number} The size of the list
   * 
   * Time Complexity: O(1) - Direct property access
   * 
   * Note: Maintaining a size counter allows instant size queries
   */
  getSize() {
    return this.size;
  }

  /**
   * IsEmpty Method: Check if list contains no elements
   * @returns {boolean} True if empty, false otherwise
   * 
   * Time Complexity: O(1) - Just checks if size is 0
   */
  isEmpty() {
    return this.size === 0;
  }

  /**
   * Clear Method: Remove all elements from the list
   * 
   * Algorithm:
   * 1. Reset head pointer to null
   * 2. Reset size to 0
   * 
   * Time Complexity: O(1) - Just resets pointers
   * 
   * Note: JavaScript garbage collector will clean up orphaned nodes
   */
  clear() {
    this.head = null;
    this.size = 0;
  }

  /**
   * Find Method: Search for a player by their unique ID
   * @param {string} playerId - The unique identifier to search for
   * @returns {Object|null} The Player object if found, null otherwise
   * 
   * Algorithm (Pseudocode):
   * ----------------------
   * 1. SET current = head
   * 2. WHILE current != null:
   *      a. IF current.data.getId() == playerId:
   *           RETURN current.data (found!)
   *      b. SET current = current.next
   * 3. RETURN null (not found)
   * ----------------------
   * 
   * Time Complexity: O(n) - Linear search through list
   * Space Complexity: O(1) - No additional space needed
   * 
   * Used by: TeamManager.getPlayer() to lookup specific players
   */
  find(playerId) {
    let current = this.head;

    // Traverse the list searching for matching ID
    while (current !== null) {
      const player = current.getData();

      // Check if this node contains the target player
      if (player && player.getId() === playerId) {
        return player;  // Found it!
      }

      current = current.getNext();  // Move to next node
    }

    return null;  // Player not found in list
  }
}
