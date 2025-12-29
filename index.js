const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { EventEmitter } = require('events');

/**
 * Custom Error Classes
 */
class DataraError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DataraError';
  }
}

class ValidationError extends DataraError {
  constructor(message, key, value) {
    super(message);
    this.name = 'ValidationError';
    this.key = key;
    this.value = value;
  }
}

class EncryptionError extends DataraError {
  constructor(message) {
    super(message);
    this.name = 'EncryptionError';
  }
}

class TransactionError extends DataraError {
  constructor(message) {
    super(message);
    this.name = 'TransactionError';
  }
}

/**
 * Query Builder Class
 */
class QueryBuilder {
  constructor(data, key) {
    this.data = Array.isArray(data) ? [...data] : [];
    this.key = key;
    this._conditions = [];
    this._orderByField = null;
    this._orderDirection = 'asc';
    this._limitCount = null;
    this._skipCount = 0;
  }

  where(field, operator, value) {
    this._conditions.push({ field, operator, value });
    return this;
  }

  orderBy(field, direction = 'asc') {
    this._orderByField = field;
    this._orderDirection = direction;
    return this;
  }

  limit(count) {
    this._limitCount = count;
    return this;
  }

  skip(count) {
    this._skipCount = count;
    return this;
  }

  get() {
    let result = [...this.data];

    // Apply conditions
    for (const condition of this._conditions) {
      result = result.filter(item => {
        const itemValue = this._getNestedValue(item, condition.field);
        return this._compare(itemValue, condition.operator, condition.value);
      });
    }

    // Apply ordering
    if (this._orderByField) {
      result.sort((a, b) => {
        const aVal = this._getNestedValue(a, this._orderByField);
        const bVal = this._getNestedValue(b, this._orderByField);
        
        let comparison = 0;
        if (aVal < bVal) comparison = -1;
        if (aVal > bVal) comparison = 1;
        
        return this._orderDirection === 'desc' ? -comparison : comparison;
      });
    }

    // Apply skip
    if (this._skipCount > 0) {
      result = result.slice(this._skipCount);
    }

    // Apply limit
    if (this._limitCount !== null) {
      result = result.slice(0, this._limitCount);
    }

    return result;
  }

  first() {
    const results = this.limit(1).get();
    return results[0] || null;
  }

  count() {
    return this.get().length;
  }

  _getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }

  _compare(itemValue, operator, value) {
    switch (operator) {
      case '==':
      case '===':
        return itemValue === value;
      case '!=':
      case '!==':
        return itemValue !== value;
      case '>':
        return itemValue > value;
      case '>=':
        return itemValue >= value;
      case '<':
        return itemValue < value;
      case '<=':
        return itemValue <= value;
      case 'includes':
        return String(itemValue).includes(value);
      case 'startsWith':
        return String(itemValue).startsWith(value);
      case 'endsWith':
        return String(itemValue).endsWith(value);
      case 'in':
        return Array.isArray(value) && value.includes(itemValue);
      case 'notIn':
        return Array.isArray(value) && !value.includes(itemValue);
      case 'regex':
        return value instanceof RegExp && value.test(itemValue);
      default:
        return itemValue === value;
    }
  }
}

/**
 * Collection Class
 */
class Collection {
  constructor(datara, name) {
    this.datara = datara;
    this.name = name;
    this._ensureExists();
  }

  _ensureExists() {
    if (!this.datara.has(this.name)) {
      this.datara.set(this.name, []);
    }
  }

  _generateId() {
    return crypto.randomUUID ? crypto.randomUUID() : 
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
  }

  insert(doc) {
    const data = this.datara.get(this.name);
    const newDoc = {
      _id: this._generateId(),
      ...doc,
      _createdAt: new Date().toISOString(),
      _updatedAt: new Date().toISOString()
    };
    data.push(newDoc);
    this.datara.set(this.name, data);
    return newDoc;
  }

  insertMany(docs) {
    return docs.map(doc => this.insert(doc));
  }

  findById(id) {
    const data = this.datara.get(this.name);
    return data.find(doc => doc._id === id) || null;
  }

  findOne(query) {
    const data = this.datara.get(this.name);
    return data.find(doc => this._matchQuery(doc, query)) || null;
  }

  findMany(query = {}) {
    const data = this.datara.get(this.name);
    if (Object.keys(query).length === 0) return data;
    return data.filter(doc => this._matchQuery(doc, query));
  }

  updateById(id, updates) {
    const data = this.datara.get(this.name);
    const index = data.findIndex(doc => doc._id === id);
    if (index === -1) return null;
    
    data[index] = {
      ...data[index],
      ...updates,
      _id: data[index]._id,
      _createdAt: data[index]._createdAt,
      _updatedAt: new Date().toISOString()
    };
    this.datara.set(this.name, data);
    return data[index];
  }

  updateOne(query, updates) {
    const doc = this.findOne(query);
    if (!doc) return null;
    return this.updateById(doc._id, updates);
  }

  updateMany(query, updates) {
    const docs = this.findMany(query);
    return docs.map(doc => this.updateById(doc._id, updates));
  }

  deleteById(id) {
    const data = this.datara.get(this.name);
    const index = data.findIndex(doc => doc._id === id);
    if (index === -1) return false;
    
    data.splice(index, 1);
    this.datara.set(this.name, data);
    return true;
  }

  deleteOne(query) {
    const doc = this.findOne(query);
    if (!doc) return false;
    return this.deleteById(doc._id);
  }

  deleteMany(query) {
    const docs = this.findMany(query);
    let count = 0;
    docs.forEach(doc => {
      if (this.deleteById(doc._id)) count++;
    });
    return count;
  }

  count(query = {}) {
    return this.findMany(query).length;
  }

  drop() {
    this.datara.delete(this.name);
  }

  _matchQuery(doc, query) {
    for (const [key, value] of Object.entries(query)) {
      const docValue = this._getNestedValue(doc, key);
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Handle operators like $gt, $lt, $in, etc.
        for (const [op, opValue] of Object.entries(value)) {
          if (!this._compareOp(docValue, op, opValue)) return false;
        }
      } else {
        if (docValue !== value) return false;
      }
    }
    return true;
  }

  _compareOp(docValue, op, value) {
    switch (op) {
      case '$eq': return docValue === value;
      case '$ne': return docValue !== value;
      case '$gt': return docValue > value;
      case '$gte': return docValue >= value;
      case '$lt': return docValue < value;
      case '$lte': return docValue <= value;
      case '$in': return Array.isArray(value) && value.includes(docValue);
      case '$nin': return Array.isArray(value) && !value.includes(docValue);
      case '$regex': return new RegExp(value).test(docValue);
      case '$exists': return value ? docValue !== undefined : docValue === undefined;
      default: return true;
    }
  }

  _getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }
}

/**
 * Datara - Modern JSON Database Module
 * @author devraikou
 * @version 2.0.0
 */
class Datara extends EventEmitter {
  /**
   * Creates a new Datara instance
   * @param {string} dbPath - Path to the JSON database file
   * @param {Object} options - Configuration options
   */
  constructor(dbPath, options = {}) {
    super();
    
    if (!dbPath) {
      throw new DataraError('Database path is required');
    }

    this.dbPath = path.resolve(dbPath);
    this.options = {
      autoSave: options.autoSave !== undefined ? options.autoSave : true,
      pretty: options.pretty !== undefined ? options.pretty : true,
      indentSize: options.indentSize || 2,
      encryption: options.encryption || null,
      compression: options.compression || false,
      backupInterval: options.backupInterval || null,
      maxBackups: options.maxBackups || 5,
      schema: options.schema || null,
      timestamps: options.timestamps !== undefined ? options.timestamps : false
    };
    
    this.data = {};
    this._ttlTimers = new Map();
    this._watchers = new Map();
    this._plugins = [];
    this._transactionActive = false;
    this._transactionSnapshot = null;
    this._backupTimer = null;
    this._collections = new Map();
    
    this._ensureDbExists();
    this._load();
    this._startBackupInterval();
    this._restoreTTLs();
  }

  // ==================== Core Methods ====================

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
      this._writeFile({});
    }
  }

  /**
   * Writes data to file with optional encryption/compression
   * @private
   */
  _writeFile(data) {
    let content = this.options.pretty 
      ? JSON.stringify(data, null, this.options.indentSize)
      : JSON.stringify(data);
    
    if (this.options.compression) {
      content = zlib.gzipSync(content).toString('base64');
    }
    
    if (this.options.encryption) {
      content = this._encrypt(content);
    }
    
    fs.writeFileSync(this.dbPath, content, 'utf8');
  }

  /**
   * Reads data from file with optional decryption/decompression
   * @private
   */
  _readFile() {
    let content = fs.readFileSync(this.dbPath, 'utf8');
    
    if (!content) return {};
    
    if (this.options.encryption) {
      content = this._decrypt(content);
    }
    
    if (this.options.compression) {
      content = zlib.gunzipSync(Buffer.from(content, 'base64')).toString();
    }
    
    return JSON.parse(content);
  }

  /**
   * Encrypts content using AES-256-GCM
   * @private
   */
  _encrypt(text) {
    if (!this.options.encryption) return text;
    
    try {
      const key = crypto.scryptSync(this.options.encryption, 'datara-salt', 32);
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
      
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
    } catch (error) {
      throw new EncryptionError(`Encryption failed: ${error.message}`);
    }
  }

  /**
   * Decrypts content using AES-256-GCM
   * @private
   */
  _decrypt(text) {
    if (!this.options.encryption) return text;
    
    try {
      const parts = text.split(':');
      if (parts.length !== 3) {
        throw new EncryptionError('Invalid encrypted data format');
      }
      
      const [ivHex, authTagHex, encrypted] = parts;
      const key = crypto.scryptSync(this.options.encryption, 'datara-salt', 32);
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(authTag);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      throw new EncryptionError(`Decryption failed: ${error.message}`);
    }
  }

  /**
   * Loads data from the database file
   * @private
   */
  _load() {
    try {
      this.data = this._readFile();
    } catch (error) {
      if (error instanceof EncryptionError) throw error;
      throw new DataraError(`Failed to load database: ${error.message}`);
    }
  }

  /**
   * Validates data against schema
   * @private
   */
  _validate(key, value) {
    if (!this.options.schema) return true;
    
    const rootKey = key.split('.')[0];
    const schemaRule = this.options.schema[rootKey];
    
    if (!schemaRule) return true;
    
    return this._validateValue(value, schemaRule, key);
  }

  /**
   * Validates a single value against schema rule
   * @private
   */
  _validateValue(value, rule, key) {
    if (rule.required && (value === undefined || value === null)) {
      throw new ValidationError(`Field "${key}" is required`, key, value);
    }
    
    if (value === undefined || value === null) return true;
    
    if (rule.type) {
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      if (actualType !== rule.type) {
        throw new ValidationError(
          `Field "${key}" must be of type ${rule.type}, got ${actualType}`,
          key, value
        );
      }
    }
    
    if (rule.min !== undefined && typeof value === 'number' && value < rule.min) {
      throw new ValidationError(`Field "${key}" must be at least ${rule.min}`, key, value);
    }
    
    if (rule.max !== undefined && typeof value === 'number' && value > rule.max) {
      throw new ValidationError(`Field "${key}" must be at most ${rule.max}`, key, value);
    }
    
    if (rule.minLength !== undefined && typeof value === 'string' && value.length < rule.minLength) {
      throw new ValidationError(`Field "${key}" must be at least ${rule.minLength} characters`, key, value);
    }
    
    if (rule.maxLength !== undefined && typeof value === 'string' && value.length > rule.maxLength) {
      throw new ValidationError(`Field "${key}" must be at most ${rule.maxLength} characters`, key, value);
    }
    
    if (rule.pattern && typeof value === 'string') {
      const regex = rule.pattern instanceof RegExp ? rule.pattern : new RegExp(rule.pattern);
      if (!regex.test(value)) {
        throw new ValidationError(`Field "${key}" does not match pattern`, key, value);
      }
    }
    
    if (rule.enum && !rule.enum.includes(value)) {
      throw new ValidationError(
        `Field "${key}" must be one of: ${rule.enum.join(', ')}`,
        key, value
      );
    }
    
    if (rule.custom && typeof rule.custom === 'function') {
      const result = rule.custom(value);
      if (result !== true) {
        throw new ValidationError(
          result || `Field "${key}" failed custom validation`,
          key, value
        );
      }
    }
    
    return true;
  }

  /**
   * Notifies watchers of changes
   * @private
   */
  _notifyWatchers(key, newValue, oldValue) {
    for (const [watchKey, callbacks] of this._watchers.entries()) {
      if (key === watchKey || key.startsWith(watchKey + '.')) {
        callbacks.forEach(cb => cb(newValue, oldValue, key));
      }
    }
  }

  /**
   * Starts automatic backup interval
   * @private
   */
  _startBackupInterval() {
    if (this.options.backupInterval && this.options.backupInterval > 0) {
      this._backupTimer = setInterval(() => {
        this.backup();
      }, this.options.backupInterval);
    }
  }

  /**
   * Restores TTL timers from stored metadata
   * @private
   */
  _restoreTTLs() {
    const ttlData = this.data._ttl || {};
    const now = Date.now();
    
    for (const [key, expiry] of Object.entries(ttlData)) {
      const remaining = expiry - now;
      if (remaining > 0) {
        this._setTTLTimer(key, remaining);
      } else {
        this.delete(key);
      }
    }
  }

  /**
   * Sets a TTL timer for a key
   * @private
   */
  _setTTLTimer(key, ms) {
    if (this._ttlTimers.has(key)) {
      clearTimeout(this._ttlTimers.get(key));
    }
    
    const timer = setTimeout(() => {
      this.delete(key);
      this._ttlTimers.delete(key);
      if (this.data._ttl) {
        delete this.data._ttl[key];
        if (this.options.autoSave) this.save();
      }
      this.emit('expire', key);
    }, ms);
    
    this._ttlTimers.set(key, timer);
  }

  /**
   * Saves data to the database file
   * @returns {boolean} Success status
   */
  save() {
    try {
      this._writeFile(this.data);
      this.emit('save', this.data);
      return true;
    } catch (error) {
      throw new DataraError(`Failed to save database: ${error.message}`);
    }
  }

  /**
   * Saves data asynchronously
   * @returns {Promise<boolean>} Success status
   */
  async saveAsync() {
    return new Promise((resolve, reject) => {
      try {
        let content = this.options.pretty 
          ? JSON.stringify(this.data, null, this.options.indentSize)
          : JSON.stringify(this.data);
        
        if (this.options.compression) {
          content = zlib.gzipSync(content).toString('base64');
        }
        
        if (this.options.encryption) {
          content = this._encrypt(content);
        }
        
        fs.writeFile(this.dbPath, content, 'utf8', (err) => {
          if (err) reject(new DataraError(`Failed to save database: ${err.message}`));
          else {
            this.emit('save', this.data);
            resolve(true);
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  // ==================== CRUD Operations ====================

  /**
   * Sets a value in the database
   * @param {string} key - The key to set
   * @param {*} value - The value to store
   * @returns {*} The stored value
   */
  set(key, value) {
    if (!key) {
      throw new DataraError('Key is required');
    }

    this._validate(key, value);

    const oldValue = this.get(key);
    const keys = key.split('.');
    let current = this.data;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current) || typeof current[keys[i]] !== 'object' || current[keys[i]] === null) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }

    // Add timestamps if enabled
    if (this.options.timestamps && typeof value === 'object' && value !== null && !Array.isArray(value)) {
      if (!value._createdAt) {
        value._createdAt = new Date().toISOString();
      }
      value._updatedAt = new Date().toISOString();
    }

    current[keys[keys.length - 1]] = value;

    if (this.options.autoSave) {
      this.save();
    }

    this.emit('set', key, value, oldValue);
    this._notifyWatchers(key, value, oldValue);

    return value;
  }

  /**
   * Sets a value asynchronously
   * @param {string} key - The key to set
   * @param {*} value - The value to store
   * @returns {Promise<*>} The stored value
   */
  async setAsync(key, value) {
    if (!key) {
      throw new DataraError('Key is required');
    }

    this._validate(key, value);

    const oldValue = this.get(key);
    const keys = key.split('.');
    let current = this.data;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!(keys[i] in current) || typeof current[keys[i]] !== 'object' || current[keys[i]] === null) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }

    if (this.options.timestamps && typeof value === 'object' && value !== null && !Array.isArray(value)) {
      if (!value._createdAt) {
        value._createdAt = new Date().toISOString();
      }
      value._updatedAt = new Date().toISOString();
    }

    current[keys[keys.length - 1]] = value;

    if (this.options.autoSave) {
      await this.saveAsync();
    }

    this.emit('set', key, value, oldValue);
    this._notifyWatchers(key, value, oldValue);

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
   * Gets a value asynchronously
   * @param {string} key - The key to retrieve
   * @param {*} defaultValue - Default value if key doesn't exist
   * @returns {Promise<*>} The retrieved value or default value
   */
  async getAsync(key, defaultValue = undefined) {
    return Promise.resolve(this.get(key, defaultValue));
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

    const oldValue = this.get(key);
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

    // Clear TTL timer if exists
    if (this._ttlTimers.has(key)) {
      clearTimeout(this._ttlTimers.get(key));
      this._ttlTimers.delete(key);
    }

    if (this.options.autoSave) {
      this.save();
    }

    this.emit('delete', key, oldValue);
    this._notifyWatchers(key, undefined, oldValue);

    return true;
  }

  /**
   * Updates a value using a callback function
   * @param {string} key - The key to update
   * @param {Function} callback - Function that receives current value and returns new value
   * @returns {*} The new value
   */
  update(key, callback) {
    if (typeof callback !== 'function') {
      throw new DataraError('Callback must be a function');
    }
    
    const currentValue = this.get(key);
    const newValue = callback(currentValue);
    return this.set(key, newValue);
  }

  /**
   * Renames a key
   * @param {string} oldKey - The old key name
   * @param {string} newKey - The new key name
   * @returns {boolean} Success status
   */
  rename(oldKey, newKey) {
    if (!this.has(oldKey)) {
      return false;
    }
    
    const value = this.get(oldKey);
    this.delete(oldKey);
    this.set(newKey, value);
    return true;
  }

  /**
   * Clones a value to a new key
   * @param {string} sourceKey - The source key
   * @param {string} destKey - The destination key
   * @returns {*} The cloned value
   */
  clone(sourceKey, destKey) {
    const value = this.get(sourceKey);
    if (value === undefined) {
      throw new DataraError(`Key "${sourceKey}" does not exist`);
    }
    
    const clonedValue = JSON.parse(JSON.stringify(value));
    return this.set(destKey, clonedValue);
  }

  /**
   * Gets the type of a value
   * @param {string} key - The key to check
   * @returns {string} The type of the value
   */
  type(key) {
    const value = this.get(key);
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    if (Array.isArray(value)) return 'array';
    return typeof value;
  }

  /**
   * Deep merges data into a key
   * @param {string} key - The key to merge into
   * @param {Object} data - The data to merge
   * @returns {*} The merged value
   */
  merge(key, data) {
    if (typeof data !== 'object' || data === null) {
      throw new DataraError('Merge data must be an object');
    }
    
    const current = this.get(key) || {};
    if (typeof current !== 'object' || Array.isArray(current)) {
      throw new DataraError(`Cannot merge into non-object value at "${key}"`);
    }
    
    const merged = this._deepMerge(current, data);
    return this.set(key, merged);
  }

  /**
   * Deep merges two objects
   * @private
   */
  _deepMerge(target, source) {
    const result = { ...target };
    
    for (const key of Object.keys(source)) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
          result[key] = this._deepMerge(result[key], source[key]);
        } else {
          result[key] = { ...source[key] };
        }
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  // ==================== Array Operations ====================

  /**
   * Pushes a value to an array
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
   * Removes and returns the last element from an array
   * @param {string} key - The key of the array
   * @returns {*} The removed element
   */
  pop(key) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const value = current.pop();
    this.set(key, current);
    return value;
  }

  /**
   * Removes and returns the first element from an array
   * @param {string} key - The key of the array
   * @returns {*} The removed element
   */
  shift(key) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const value = current.shift();
    this.set(key, current);
    return value;
  }

  /**
   * Adds element(s) to the beginning of an array
   * @param {string} key - The key of the array
   * @param {...*} values - The values to add
   * @returns {number} The new length of the array
   */
  unshift(key, ...values) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      this.set(key, [...values]);
      return values.length;
    }

    current.unshift(...values);
    this.set(key, current);
    return current.length;
  }

  /**
   * Changes array contents by removing, replacing, or adding elements
   * @param {string} key - The key of the array
   * @param {number} start - Start index
   * @param {number} deleteCount - Number of elements to delete
   * @param {...*} items - Items to add
   * @returns {Array} Array of deleted elements
   */
  splice(key, start, deleteCount, ...items) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const removed = current.splice(start, deleteCount, ...items);
    this.set(key, current);
    return removed;
  }

  /**
   * Filters array items
   * @param {string} key - The key of the array
   * @param {Function} callback - Filter function
   * @returns {Array} Filtered array
   */
  filter(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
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
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.find(callback);
  }

  /**
   * Finds the index of an item in an array
   * @param {string} key - The key of the array
   * @param {Function} callback - Find function
   * @returns {number} The index or -1
   */
  findIndex(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.findIndex(callback);
  }

  /**
   * Maps array items
   * @param {string} key - The key of the array
   * @param {Function} callback - Map function
   * @returns {Array} Mapped array
   */
  map(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.map(callback);
  }

  /**
   * Checks if at least one element passes the test
   * @param {string} key - The key of the array
   * @param {Function} callback - Test function
   * @returns {boolean} True if at least one element passes
   */
  some(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.some(callback);
  }

  /**
   * Checks if all elements pass the test
   * @param {string} key - The key of the array
   * @param {Function} callback - Test function
   * @returns {boolean} True if all elements pass
   */
  every(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.every(callback);
  }

  /**
   * Reduces array to a single value
   * @param {string} key - The key of the array
   * @param {Function} callback - Reducer function
   * @param {*} initialValue - Initial value
   * @returns {*} The reduced value
   */
  reduce(key, callback, initialValue) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return initialValue !== undefined 
      ? current.reduce(callback, initialValue)
      : current.reduce(callback);
  }

  /**
   * Gets the index of a value in an array
   * @param {string} key - The key of the array
   * @param {*} value - The value to find
   * @returns {number} The index or -1
   */
  indexOf(key, value) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.indexOf(value);
  }

  /**
   * Checks if an array includes a value
   * @param {string} key - The key of the array
   * @param {*} value - The value to check
   * @returns {boolean} True if includes
   */
  includes(key, value) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    return current.includes(value);
  }

  /**
   * Sorts an array
   * @param {string} key - The key of the array
   * @param {Function} compareFn - Compare function
   * @returns {Array} The sorted array
   */
  sort(key, compareFn) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const sorted = [...current].sort(compareFn);
    this.set(key, sorted);
    return sorted;
  }

  /**
   * Reverses an array
   * @param {string} key - The key of the array
   * @returns {Array} The reversed array
   */
  reverse(key) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const reversed = [...current].reverse();
    this.set(key, reversed);
    return reversed;
  }

  /**
   * Flattens a nested array
   * @param {string} key - The key of the array
   * @param {number} depth - Depth to flatten
   * @returns {Array} The flattened array
   */
  flat(key, depth = 1) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const flattened = current.flat(depth);
    this.set(key, flattened);
    return flattened;
  }

  /**
   * Removes duplicate values from an array
   * @param {string} key - The key of the array
   * @returns {Array} The array with unique values
   */
  unique(key) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const uniqueArray = [...new Set(current)];
    this.set(key, uniqueArray);
    return uniqueArray;
  }

  /**
   * Removes a value from an array
   * @param {string} key - The key of the array
   * @param {*} value - The value to remove
   * @returns {boolean} True if removed
   */
  pull(key, value) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    const index = current.indexOf(value);
    if (index === -1) return false;

    current.splice(index, 1);
    this.set(key, current);
    return true;
  }

  // ==================== Math Operations ====================

  /**
   * Increments a numeric value
   * @param {string} key - The key to increment
   * @param {number} amount - Amount to increment by
   * @returns {number} The new value
   */
  increment(key, amount = 1) {
    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = current + amount;
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Decrements a numeric value
   * @param {string} key - The key to decrement
   * @param {number} amount - Amount to decrement by
   * @returns {number} The new value
   */
  decrement(key, amount = 1) {
    return this.increment(key, -amount);
  }

  /**
   * Adds to a numeric value (alias for increment)
   * @param {string} key - The key
   * @param {number} value - Value to add
   * @returns {number} The new value
   */
  add(key, value) {
    return this.increment(key, value);
  }

  /**
   * Subtracts from a numeric value
   * @param {string} key - The key
   * @param {number} value - Value to subtract
   * @returns {number} The new value
   */
  subtract(key, value) {
    return this.increment(key, -value);
  }

  /**
   * Multiplies a numeric value
   * @param {string} key - The key
   * @param {number} value - Value to multiply by
   * @returns {number} The new value
   */
  multiply(key, value) {
    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = current * value;
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Divides a numeric value
   * @param {string} key - The key
   * @param {number} value - Value to divide by
   * @returns {number} The new value
   */
  divide(key, value) {
    if (value === 0) {
      throw new DataraError('Cannot divide by zero');
    }

    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = current / value;
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Applies a modulo operation
   * @param {string} key - The key
   * @param {number} value - Value for modulo
   * @returns {number} The new value
   */
  modulo(key, value) {
    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = current % value;
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Raises to a power
   * @param {string} key - The key
   * @param {number} exponent - The exponent
   * @returns {number} The new value
   */
  power(key, exponent) {
    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = Math.pow(current, exponent);
    this.set(key, newValue);
    return newValue;
  }

  /**
   * Applies a custom math operation
   * @param {string} key - The key
   * @param {Function} operation - Math operation function
   * @returns {number} The new value
   */
  math(key, operation) {
    if (typeof operation !== 'function') {
      throw new DataraError('Operation must be a function');
    }

    const current = this.get(key, 0);
    
    if (typeof current !== 'number') {
      throw new DataraError(`Key "${key}" is not a number`);
    }

    const newValue = operation(current);
    this.set(key, newValue);
    return newValue;
  }

  // ==================== Utility Methods ====================

  /**
   * Gets all keys in the database
   * @param {string} prefix - Optional prefix to filter keys
   * @returns {Array<string>} Array of keys
   */
  keys(prefix = '') {
    const getAllKeys = (obj, currentPrefix = '') => {
      let keys = [];
      
      for (const key in obj) {
        if (key.startsWith('_')) continue; // Skip internal keys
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
    return Object.entries(this.data)
      .filter(([key]) => !key.startsWith('_'))
      .map(([, value]) => value);
  }

  /**
   * Gets all entries as [key, value] pairs
   * @returns {Array<[string, *]>} Array of entries
   */
  entries() {
    return Object.entries(this.data)
      .filter(([key]) => !key.startsWith('_'));
  }

  /**
   * Iterates over all entries
   * @param {Function} callback - Callback function
   */
  forEach(callback) {
    for (const [key, value] of this.entries()) {
      callback(value, key, this.data);
    }
  }

  /**
   * Clears all data from the database
   * @returns {boolean} Success status
   */
  clear() {
    const oldData = { ...this.data };
    this.data = {};
    
    // Clear all TTL timers
    for (const timer of this._ttlTimers.values()) {
      clearTimeout(timer);
    }
    this._ttlTimers.clear();
    
    if (this.options.autoSave) {
      this.save();
    }
    
    this.emit('clear', oldData);
    return true;
  }

  /**
   * Gets the number of top-level keys
   * @returns {number} Count of keys
   */
  size() {
    return Object.keys(this.data).filter(k => !k.startsWith('_')).length;
  }

  /**
   * Counts array items optionally with a filter
   * @param {string} key - The key of the array
   * @param {Function} callback - Optional filter function
   * @returns {number} The count
   */
  count(key, callback) {
    const current = this.get(key);

    if (!Array.isArray(current)) {
      throw new DataraError(`Key "${key}" is not an array`);
    }

    if (callback) {
      return current.filter(callback).length;
    }
    
    return current.length;
  }

  /**
   * Exports the entire database
   * @returns {Object} The database object
   */
  export() {
    const data = { ...this.data };
    delete data._ttl;
    return JSON.parse(JSON.stringify(data));
  }

  /**
   * Imports data into the database
   * @param {Object} data - Data to import
   * @param {boolean} merge - Whether to merge with existing data
   * @returns {boolean} Success status
   */
  import(data, merge = false) {
    if (typeof data !== 'object' || data === null) {
      throw new DataraError('Import data must be an object');
    }

    if (merge) {
      this.data = this._deepMerge(this.data, data);
    } else {
      this.data = { ...data };
    }

    if (this.options.autoSave) {
      this.save();
    }

    this.emit('import', data, merge);
    return true;
  }

  /**
   * Reloads data from the database file
   * @returns {boolean} Success status
   */
  reload() {
    this._load();
    this.emit('reload', this.data);
    return true;
  }

  // ==================== Query Builder ====================

  /**
   * Creates a query builder for an array
   * @param {string} key - The key of the array
   * @returns {QueryBuilder} Query builder instance
   */
  query(key) {
    const data = this.get(key);
    return new QueryBuilder(data, key);
  }

  // ==================== Collection API ====================

  /**
   * Gets or creates a collection
   * @param {string} name - Collection name
   * @returns {Collection} Collection instance
   */
  collection(name) {
    if (!this._collections.has(name)) {
      this._collections.set(name, new Collection(this, name));
    }
    return this._collections.get(name);
  }

  // ==================== TTL (Time-To-Live) ====================

  /**
   * Sets a value with TTL
   * @param {string} key - The key to set
   * @param {*} value - The value to store
   * @param {number} ttl - Time to live in milliseconds
   * @returns {*} The stored value
   */
  setWithTTL(key, value, ttl) {
    this.set(key, value);
    
    // Store TTL metadata
    if (!this.data._ttl) {
      this.data._ttl = {};
    }
    this.data._ttl[key] = Date.now() + ttl;
    
    this._setTTLTimer(key, ttl);
    
    if (this.options.autoSave) {
      this.save();
    }
    
    return value;
  }

  /**
   * Gets the remaining TTL for a key
   * @param {string} key - The key to check
   * @returns {number|null} Remaining TTL in ms or null
   */
  getTTL(key) {
    if (!this.data._ttl || !this.data._ttl[key]) {
      return null;
    }
    
    const remaining = this.data._ttl[key] - Date.now();
    return remaining > 0 ? remaining : null;
  }

  /**
   * Removes TTL from a key (makes it persistent)
   * @param {string} key - The key
   * @returns {boolean} Success status
   */
  persist(key) {
    if (this._ttlTimers.has(key)) {
      clearTimeout(this._ttlTimers.get(key));
      this._ttlTimers.delete(key);
    }
    
    if (this.data._ttl && this.data._ttl[key]) {
      delete this.data._ttl[key];
      if (this.options.autoSave) this.save();
    }
    
    return true;
  }

  // ==================== Watch/Observer ====================

  /**
   * Watches a key for changes
   * @param {string} key - The key to watch
   * @param {Function} callback - Callback on change
   * @returns {Function} Unwatch function
   */
  watch(key, callback) {
    if (!this._watchers.has(key)) {
      this._watchers.set(key, []);
    }
    
    this._watchers.get(key).push(callback);
    
    return () => {
      const callbacks = this._watchers.get(key);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * Removes all watchers for a key
   * @param {string} key - The key to unwatch
   */
  unwatch(key) {
    this._watchers.delete(key);
  }

  // ==================== Transactions ====================

  /**
   * Begins a transaction
   */
  beginTransaction() {
    if (this._transactionActive) {
      throw new TransactionError('Transaction already active');
    }
    
    this._transactionActive = true;
    this._transactionSnapshot = JSON.stringify(this.data);
    this.emit('transactionBegin');
  }

  /**
   * Commits the current transaction
   */
  commit() {
    if (!this._transactionActive) {
      throw new TransactionError('No active transaction');
    }
    
    this._transactionActive = false;
    this._transactionSnapshot = null;
    this.save();
    this.emit('transactionCommit');
  }

  /**
   * Rolls back the current transaction
   */
  rollback() {
    if (!this._transactionActive) {
      throw new TransactionError('No active transaction');
    }
    
    this.data = JSON.parse(this._transactionSnapshot);
    this._transactionActive = false;
    this._transactionSnapshot = null;
    this.emit('transactionRollback');
  }

  /**
   * Checks if a transaction is active
   * @returns {boolean} True if transaction is active
   */
  inTransaction() {
    return this._transactionActive;
  }

  // ==================== Backup/Restore ====================

  /**
   * Creates a backup of the database
   * @param {string} backupPath - Optional custom backup path
   * @returns {string} The backup file path
   */
  backup(backupPath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const defaultPath = `${this.dbPath}.backup-${timestamp}`;
    const finalPath = backupPath || defaultPath;
    
    fs.copyFileSync(this.dbPath, finalPath);
    
    // Cleanup old backups
    this._cleanupBackups();
    
    this.emit('backup', finalPath);
    return finalPath;
  }

  /**
   * Restores from a backup
   * @param {string} backupPath - Path to the backup file
   * @returns {boolean} Success status
   */
  restore(backupPath) {
    if (!fs.existsSync(backupPath)) {
      throw new DataraError(`Backup file not found: ${backupPath}`);
    }
    
    fs.copyFileSync(backupPath, this.dbPath);
    this._load();
    
    this.emit('restore', backupPath);
    return true;
  }

  /**
   * Lists all available backups
   * @returns {Array<string>} Array of backup file paths
   */
  listBackups() {
    const dir = path.dirname(this.dbPath);
    const baseName = path.basename(this.dbPath);
    
    const files = fs.readdirSync(dir);
    return files
      .filter(f => f.startsWith(`${baseName}.backup-`))
      .map(f => path.join(dir, f))
      .sort()
      .reverse();
  }

  /**
   * Cleans up old backups
   * @private
   */
  _cleanupBackups() {
    const backups = this.listBackups();
    
    if (backups.length > this.options.maxBackups) {
      const toDelete = backups.slice(this.options.maxBackups);
      toDelete.forEach(backup => {
        try {
          fs.unlinkSync(backup);
        } catch (e) {
          // Ignore cleanup errors
        }
      });
    }
  }

  // ==================== Plugin System ====================

  /**
   * Registers a plugin
   * @param {Object} plugin - Plugin object with install method
   * @returns {Datara} This instance for chaining
   */
  use(plugin) {
    if (typeof plugin.install !== 'function') {
      throw new DataraError('Plugin must have an install method');
    }
    
    plugin.install(this);
    this._plugins.push(plugin);
    
    return this;
  }

  // ==================== Cleanup ====================

  /**
   * Closes the database and cleans up resources
   */
  close() {
    // Clear backup interval
    if (this._backupTimer) {
      clearInterval(this._backupTimer);
    }
    
    // Clear all TTL timers
    for (const timer of this._ttlTimers.values()) {
      clearTimeout(timer);
    }
    this._ttlTimers.clear();
    
    // Clear watchers
    this._watchers.clear();
    
    // Save final state
    if (this.options.autoSave) {
      this.save();
    }
    
    this.emit('close');
  }
}

// Export classes
module.exports = Datara;
module.exports.Datara = Datara;
module.exports.DataraError = DataraError;
module.exports.ValidationError = ValidationError;
module.exports.EncryptionError = EncryptionError;
module.exports.TransactionError = TransactionError;
module.exports.QueryBuilder = QueryBuilder;
module.exports.Collection = Collection;
