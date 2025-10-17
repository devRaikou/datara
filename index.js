const fs = require('fs');
const path = require('path');

/**
 * Datara - Modern JSON Database Module
 * @author devraikou
 */
class Datara {
  /**
   * Creates a new Datara instance
   * @param {string} dbPath - Path to the JSON database file
   * @param {Object} options - Configuration options
   * @param {boolean} options.autoSave - Automatically save after each operation (default: true)
   * @param {boolean} options.pretty - Pretty print JSON (default: true)
   * @param {number} options.indentSize - Indentation size for pretty print (default: 2)
   */
  constructor(dbPath, options = {}) {
    if (!dbPath) {
      throw new Error('Database path is required');
    }

    this.dbPath = path.resolve(dbPath);
    this.options = {
      autoSave: options.autoSave !== undefined ? options.autoSave : true,
      pretty: options.pretty !== undefined ? options.pretty : true,
      indentSize: options.indentSize || 2
    };
    
    this.data = {};
    this._ensureDbExists();
    this._load();
  }

  /**
   * Ensures the database file exists
   * @private
   */
  _ensureDbExists() {
    const dir = path.dirname(this.dbPath);
    
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!fs.existsSync(this.dbPath)) {
      fs.writeFileSync(this.dbPath, '{}', 'utf8');
    }
  }

  /**
   * Loads data from the database file
   * @private
   */
  _load() {
    try {
      const content = fs.readFileSync(this.dbPath, 'utf8');
      this.data = JSON.parse(content || '{}');
    } catch (error) {
      throw new Error(`Failed to load database: ${error.message}`);
    }
  }

  /**
   * Saves data to the database file
   * @returns {boolean} Success status
   */
  save() {
    try {
      const content = this.options.pretty 
        ? JSON.stringify(this.data, null, this.options.indentSize)
        : JSON.stringify(this.data);
      
      fs.writeFileSync(this.dbPath, content, 'utf8');
      return true;
    } catch (error) {
      throw new Error(`Failed to save database: ${error.message}`);
    }
  }

  /**
   * Sets a value in the database
   * @param {string} key - The key to set
   * @param {*} value - The value to store
   * @returns {*} The stored value
   */
  set(key, value) {
    if (!key) {
      throw new Error('Key is required');
    }

    const keys = key.split('.');
    let current = this.data;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current) || typeof current[keys[i]] !== 'object') {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }

    current[keys[keys.length - 1]] = value;

    if (this.options.autoSave) {
      this.save();
    }

    return value;
  }

  /**
   * Gets a value from the database
   * @param {string} key - The key to retrieve
   * @param {*} defaultValue - Default value if key doesn't exist
   * @returns {*} The retrieved value or default value
   */
  get(key, defaultValue = undefined) {
    if (!key) {
      return this.data;
    }

    const keys = key.split('.');
    let current = this.data;

    for (const k of keys) {
      if (current === null || current === undefined || !(k in current)) {
        return defaultValue;
      }
      current = current[k];
    }

    return current;
  }

  /**
   * Checks if a key exists in the database
   * @param {string} key - The key to check
   * @returns {boolean} True if key exists
   */
  has(key) {
    if (!key) {
      return false;
    }

    const keys = key.split('.');
    let current = this.data;

    for (const k of keys) {
      if (current === null || current === undefined || !(k in current)) {
        return false;
      }
      current = current[k];
    }

    return true;
  }

  /**
   * Deletes a key from the database
   * @param {string} key - The key to delete
   * @returns {boolean} True if key was deleted
   */
  delete(key) {
    if (!key) {
      return false;
    }

    const keys = key.split('.');
    let current = this.data;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current)) {
        return false;
      }
      current = current[keys[i]];
    }

    const lastKey = keys[keys.length - 1];
    if (!(lastKey in current)) {
      return false;
    }

    delete current[lastKey];

    if (this.options.autoSave) {
      this.save();
    }

    return true;
  }

  /**
   * Pushes a value to an array in the database
   * @param {string} key - The key of the array
   * @param {*} value - The value to push
   * @returns {number} The new length of the array
   */
  push(key, value) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      this.set(key, [value]);
      return 1;
    }

    current.push(value);
    this.set(key, current);
    return current.length;
  }

  /**
   * Filters array items in the database
   * @param {string} key - The key of the array
   * @param {Function} callback - Filter function
   * @returns {Array} Filtered array
   */
  filter(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new Error(`Key "${key}" is not an array`);
    }

    return current.filter(callback);
  }

  /**
   * Finds an item in an array
   * @param {string} key - The key of the array
   * @param {Function} callback - Find function
   * @returns {*} Found item or undefined
   */
  find(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new Error(`Key "${key}" is not an array`);
    }

    return current.find(callback);
  }

  /**
   * Maps array items in the database
   * @param {string} key - The key of the array
   * @param {Function} callback - Map function
   * @returns {Array} Mapped array
   */
  map(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new Error(`Key "${key}" is not an array`);
    }

    return current.map(callback);
  }

  /**
   * Gets all keys in the database
   * @param {string} prefix - Optional prefix to filter keys
   * @returns {Array<string>} Array of keys
   */
  keys(prefix = '') {
    const getAllKeys = (obj, currentPrefix = '') => {
      let keys = [];
      
      for (const key in obj) {
        const fullKey = currentPrefix ? `${currentPrefix}.${key}` : key;
        keys.push(fullKey);
        
        if (obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
          keys = keys.concat(getAllKeys(obj[key], fullKey));
        }
      }
      
      return keys;
    };

    const allKeys = getAllKeys(this.data);
    
    if (prefix) {
      return allKeys.filter(key => key.startsWith(prefix));
    }
    
    return allKeys;
  }

  /**
   * Gets all values in the database
   * @returns {Array<*>} Array of values
   */
  values() {
    return Object.values(this.data);
  }

  /**
   * Clears all data from the database
   * @returns {boolean} Success status
   */
  clear() {
    this.data = {};
    
    if (this.options.autoSave) {
      this.save();
    }
    
    return true;
  }

  /**
   * Gets the number of top-level keys
   * @returns {number} Count of keys
   */
  size() {
    return Object.keys(this.data).length;
  }

  /**
   * Exports the entire database
   * @returns {Object} The database object
   */
  export() {
    return JSON.parse(JSON.stringify(this.data));
  }

  /**
   * Imports data into the database
   * @param {Object} data - Data to import
   * @param {boolean} merge - Whether to merge with existing data
   * @returns {boolean} Success status
   */
  import(data, merge = false) {
    if (typeof data !== 'object' || data === null) {
      throw new Error('Import data must be an object');
    }

    if (merge) {
      this.data = { ...this.data, ...data };
    } else {
      this.data = { ...data };
    }

    if (this.options.autoSave) {
      this.save();
    }

    return true;
  }

  /**
   * Increments a numeric value
   * @param {string} key - The key to increment
   * @param {number} amount - Amount to increment by (default: 1)
   * @returns {number} The new value
   */
  increment(key, amount = 1) {
    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new Error(`Key "${key}" is not a number`);
    }

    const newValue = current + amount;
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Decrements a numeric value
   * @param {string} key - The key to decrement
   * @param {number} amount - Amount to decrement by (default: 1)
   * @returns {number} The new value
   */
  decrement(key, amount = 1) {
    return this.increment(key, -amount);
  }

  /**
   * Reloads data from the database file
   * @returns {boolean} Success status
   */
  reload() {
    this._load();
    return true;
  }
}

module.exports = Datara;
