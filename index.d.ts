/**
 * Datara - Modern JSON Database Module
 * @author devraikou
 * @version 2.0.0
 */

import { EventEmitter } from 'events';

// ==================== Error Classes ====================

export class DataraError extends Error {
  name: 'DataraError';
}

export class ValidationError extends DataraError {
  name: 'ValidationError';
  key: string;
  value: any;
  constructor(message: string, key: string, value: any);
}

export class EncryptionError extends DataraError {
  name: 'EncryptionError';
}

export class TransactionError extends DataraError {
  name: 'TransactionError';
}

// ==================== Options & Config ====================

export interface SchemaRule {
  /** Data type: 'string' | 'number' | 'boolean' | 'object' | 'array' */
  type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
  /** Whether the field is required */
  required?: boolean;
  /** Minimum value for numbers */
  min?: number;
  /** Maximum value for numbers */
  max?: number;
  /** Minimum length for strings */
  minLength?: number;
  /** Maximum length for strings */
  maxLength?: number;
  /** Regex pattern for strings */
  pattern?: RegExp | string;
  /** Allowed values */
  enum?: any[];
  /** Custom validation function */
  custom?: (value: any) => boolean | string;
}

export interface DataraOptions {
  /** Automatically save after each operation (default: true) */
  autoSave?: boolean;
  /** Pretty print JSON (default: true) */
  pretty?: boolean;
  /** Indentation size for pretty print (default: 2) */
  indentSize?: number;
  /** Encryption password for AES-256-GCM encryption */
  encryption?: string | null;
  /** Enable gzip compression */
  compression?: boolean;
  /** Automatic backup interval in milliseconds */
  backupInterval?: number | null;
  /** Maximum number of backups to keep (default: 5) */
  maxBackups?: number;
  /** Schema validation rules */
  schema?: Record<string, SchemaRule> | null;
  /** Automatically add timestamps to objects */
  timestamps?: boolean;
}

// ==================== Query Builder ====================

export class QueryBuilder<T = any> {
  constructor(data: T[], key: string);
  
  /**
   * Adds a where condition
   * @param field - The field to compare
   * @param operator - Comparison operator
   * @param value - The value to compare against
   */
  where(field: string, operator: '==' | '===' | '!=' | '!==' | '>' | '>=' | '<' | '<=' | 'includes' | 'startsWith' | 'endsWith' | 'in' | 'notIn' | 'regex', value: any): this;
  
  /**
   * Orders results by a field
   * @param field - The field to order by
   * @param direction - 'asc' or 'desc'
   */
  orderBy(field: string, direction?: 'asc' | 'desc'): this;
  
  /**
   * Limits the number of results
   * @param count - Maximum number of results
   */
  limit(count: number): this;
  
  /**
   * Skips a number of results
   * @param count - Number of results to skip
   */
  skip(count: number): this;
  
  /**
   * Executes the query and returns results
   */
  get(): T[];
  
  /**
   * Returns the first matching result
   */
  first(): T | null;
  
  /**
   * Returns the count of matching results
   */
  count(): number;
}

// ==================== Collection ====================

export interface CollectionDocument {
  _id: string;
  _createdAt: string;
  _updatedAt: string;
  [key: string]: any;
}

export interface CollectionQuery {
  [key: string]: any | {
    $eq?: any;
    $ne?: any;
    $gt?: number;
    $gte?: number;
    $lt?: number;
    $lte?: number;
    $in?: any[];
    $nin?: any[];
    $regex?: string | RegExp;
    $exists?: boolean;
  };
}

export class Collection<T extends Record<string, any> = Record<string, any>> {
  constructor(datara: Datara, name: string);
  
  /** Collection name */
  name: string;
  
  /**
   * Inserts a new document
   * @param doc - The document to insert
   * @returns The inserted document with _id
   */
  insert(doc: T): T & CollectionDocument;
  
  /**
   * Inserts multiple documents
   * @param docs - Array of documents to insert
   * @returns Array of inserted documents
   */
  insertMany(docs: T[]): (T & CollectionDocument)[];
  
  /**
   * Finds a document by ID
   * @param id - The document ID
   */
  findById(id: string): (T & CollectionDocument) | null;
  
  /**
   * Finds one document matching the query
   * @param query - The query object
   */
  findOne(query: CollectionQuery): (T & CollectionDocument) | null;
  
  /**
   * Finds all documents matching the query
   * @param query - The query object (optional)
   */
  findMany(query?: CollectionQuery): (T & CollectionDocument)[];
  
  /**
   * Updates a document by ID
   * @param id - The document ID
   * @param updates - The updates to apply
   */
  updateById(id: string, updates: Partial<T>): (T & CollectionDocument) | null;
  
  /**
   * Updates one document matching the query
   * @param query - The query object
   * @param updates - The updates to apply
   */
  updateOne(query: CollectionQuery, updates: Partial<T>): (T & CollectionDocument) | null;
  
  /**
   * Updates all documents matching the query
   * @param query - The query object
   * @param updates - The updates to apply
   */
  updateMany(query: CollectionQuery, updates: Partial<T>): (T & CollectionDocument)[];
  
  /**
   * Deletes a document by ID
   * @param id - The document ID
   */
  deleteById(id: string): boolean;
  
  /**
   * Deletes one document matching the query
   * @param query - The query object
   */
  deleteOne(query: CollectionQuery): boolean;
  
  /**
   * Deletes all documents matching the query
   * @param query - The query object
   * @returns Number of deleted documents
   */
  deleteMany(query: CollectionQuery): number;
  
  /**
   * Counts documents matching the query
   * @param query - The query object (optional)
   */
  count(query?: CollectionQuery): number;
  
  /**
   * Drops the entire collection
   */
  drop(): void;
}

// ==================== Plugin ====================

export interface DataraPlugin {
  /**
   * Install method called when plugin is registered
   * @param datara - The Datara instance
   */
  install(datara: Datara): void;
}

// ==================== Main Class ====================

export default class Datara extends EventEmitter {
  /** Path to the database file */
  public dbPath: string;
  
  /** Configuration options */
  public options: Required<DataraOptions>;
  
  /** Internal data storage */
  public data: Record<string, any>;

  /**
   * Creates a new Datara instance
   * @param dbPath - Path to the JSON database file
   * @param options - Configuration options
   */
  constructor(dbPath: string, options?: DataraOptions);

  // ==================== Core Methods ====================

  /**
   * Saves data to the database file
   * @returns Success status
   */
  save(): boolean;

  /**
   * Saves data asynchronously
   * @returns Promise resolving to success status
   */
  saveAsync(): Promise<boolean>;

  // ==================== CRUD Operations ====================

  /**
   * Sets a value in the database
   * @param key - The key to set (supports dot notation)
   * @param value - The value to store
   * @returns The stored value
   */
  set<T = any>(key: string, value: T): T;

  /**
   * Sets a value asynchronously
   * @param key - The key to set (supports dot notation)
   * @param value - The value to store
   * @returns Promise resolving to the stored value
   */
  setAsync<T = any>(key: string, value: T): Promise<T>;

  /**
   * Gets a value from the database
   * @param key - The key to retrieve (supports dot notation)
   * @param defaultValue - Default value if key doesn't exist
   * @returns The retrieved value or default value
   */
  get<T = any>(key?: string, defaultValue?: T): T;

  /**
   * Gets a value asynchronously
   * @param key - The key to retrieve
   * @param defaultValue - Default value if key doesn't exist
   * @returns Promise resolving to the value
   */
  getAsync<T = any>(key?: string, defaultValue?: T): Promise<T>;

  /**
   * Checks if a key exists in the database
   * @param key - The key to check
   * @returns True if key exists
   */
  has(key: string): boolean;

  /**
   * Deletes a key from the database
   * @param key - The key to delete
   * @returns True if key was deleted
   */
  delete(key: string): boolean;

  /**
   * Updates a value using a callback function
   * @param key - The key to update
   * @param callback - Function receiving current value, returning new value
   * @returns The new value
   */
  update<T = any>(key: string, callback: (currentValue: T) => T): T;

  /**
   * Renames a key
   * @param oldKey - The old key name
   * @param newKey - The new key name
   * @returns Success status
   */
  rename(oldKey: string, newKey: string): boolean;

  /**
   * Clones a value to a new key
   * @param sourceKey - The source key
   * @param destKey - The destination key
   * @returns The cloned value
   */
  clone<T = any>(sourceKey: string, destKey: string): T;

  /**
   * Gets the type of a value
   * @param key - The key to check
   * @returns The type ('string' | 'number' | 'boolean' | 'object' | 'array' | 'null' | 'undefined')
   */
  type(key: string): 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null' | 'undefined';

  /**
   * Deep merges data into a key
   * @param key - The key to merge into
   * @param data - The data to merge
   * @returns The merged value
   */
  merge<T = any>(key: string, data: Partial<T>): T;

  // ==================== Array Operations ====================

  /**
   * Pushes a value to an array
   * @param key - The key of the array
   * @param value - The value to push
   * @returns The new length of the array
   */
  push<T = any>(key: string, value: T): number;

  /**
   * Removes and returns the last element from an array
   * @param key - The key of the array
   * @returns The removed element
   */
  pop<T = any>(key: string): T | undefined;

  /**
   * Removes and returns the first element from an array
   * @param key - The key of the array
   * @returns The removed element
   */
  shift<T = any>(key: string): T | undefined;

  /**
   * Adds element(s) to the beginning of an array
   * @param key - The key of the array
   * @param values - The values to add
   * @returns The new length of the array
   */
  unshift<T = any>(key: string, ...values: T[]): number;

  /**
   * Changes array contents by removing, replacing, or adding elements
   * @param key - The key of the array
   * @param start - Start index
   * @param deleteCount - Number of elements to delete
   * @param items - Items to add
   * @returns Array of deleted elements
   */
  splice<T = any>(key: string, start: number, deleteCount: number, ...items: T[]): T[];

  /**
   * Filters array items
   * @param key - The key of the array
   * @param callback - Filter function
   * @returns Filtered array
   */
  filter<T = any>(key: string, callback: (value: T, index: number, array: T[]) => boolean): T[];

  /**
   * Finds an item in an array
   * @param key - The key of the array
   * @param callback - Find function
   * @returns Found item or undefined
   */
  find<T = any>(key: string, callback: (value: T, index: number, array: T[]) => boolean): T | undefined;

  /**
   * Finds the index of an item in an array
   * @param key - The key of the array
   * @param callback - Find function
   * @returns The index or -1
   */
  findIndex<T = any>(key: string, callback: (value: T, index: number, array: T[]) => boolean): number;

  /**
   * Maps array items
   * @param key - The key of the array
   * @param callback - Map function
   * @returns Mapped array
   */
  map<T = any, U = any>(key: string, callback: (value: T, index: number, array: T[]) => U): U[];

  /**
   * Checks if at least one element passes the test
   * @param key - The key of the array
   * @param callback - Test function
   * @returns True if at least one element passes
   */
  some<T = any>(key: string, callback: (value: T, index: number, array: T[]) => boolean): boolean;

  /**
   * Checks if all elements pass the test
   * @param key - The key of the array
   * @param callback - Test function
   * @returns True if all elements pass
   */
  every<T = any>(key: string, callback: (value: T, index: number, array: T[]) => boolean): boolean;

  /**
   * Reduces array to a single value
   * @param key - The key of the array
   * @param callback - Reducer function
   * @param initialValue - Initial value
   * @returns The reduced value
   */
  reduce<T = any, U = any>(key: string, callback: (accumulator: U, value: T, index: number, array: T[]) => U, initialValue?: U): U;

  /**
   * Gets the index of a value in an array
   * @param key - The key of the array
   * @param value - The value to find
   * @returns The index or -1
   */
  indexOf<T = any>(key: string, value: T): number;

  /**
   * Checks if an array includes a value
   * @param key - The key of the array
   * @param value - The value to check
   * @returns True if includes
   */
  includes<T = any>(key: string, value: T): boolean;

  /**
   * Sorts an array
   * @param key - The key of the array
   * @param compareFn - Compare function
   * @returns The sorted array
   */
  sort<T = any>(key: string, compareFn?: (a: T, b: T) => number): T[];

  /**
   * Reverses an array
   * @param key - The key of the array
   * @returns The reversed array
   */
  reverse<T = any>(key: string): T[];

  /**
   * Flattens a nested array
   * @param key - The key of the array
   * @param depth - Depth to flatten (default: 1)
   * @returns The flattened array
   */
  flat<T = any>(key: string, depth?: number): T[];

  /**
   * Removes duplicate values from an array
   * @param key - The key of the array
   * @returns The array with unique values
   */
  unique<T = any>(key: string): T[];

  /**
   * Removes a value from an array
   * @param key - The key of the array
   * @param value - The value to remove
   * @returns True if removed
   */
  pull<T = any>(key: string, value: T): boolean;

  // ==================== Math Operations ====================

  /**
   * Increments a numeric value
   * @param key - The key to increment
   * @param amount - Amount to increment by (default: 1)
   * @returns The new value
   */
  increment(key: string, amount?: number): number;

  /**
   * Decrements a numeric value
   * @param key - The key to decrement
   * @param amount - Amount to decrement by (default: 1)
   * @returns The new value
   */
  decrement(key: string, amount?: number): number;

  /**
   * Adds to a numeric value (alias for increment)
   * @param key - The key
   * @param value - Value to add
   * @returns The new value
   */
  add(key: string, value: number): number;

  /**
   * Subtracts from a numeric value
   * @param key - The key
   * @param value - Value to subtract
   * @returns The new value
   */
  subtract(key: string, value: number): number;

  /**
   * Multiplies a numeric value
   * @param key - The key
   * @param value - Value to multiply by
   * @returns The new value
   */
  multiply(key: string, value: number): number;

  /**
   * Divides a numeric value
   * @param key - The key
   * @param value - Value to divide by
   * @returns The new value
   */
  divide(key: string, value: number): number;

  /**
   * Applies a modulo operation
   * @param key - The key
   * @param value - Value for modulo
   * @returns The new value
   */
  modulo(key: string, value: number): number;

  /**
   * Raises to a power
   * @param key - The key
   * @param exponent - The exponent
   * @returns The new value
   */
  power(key: string, exponent: number): number;

  /**
   * Applies a custom math operation
   * @param key - The key
   * @param operation - Math operation function
   * @returns The new value
   */
  math(key: string, operation: (value: number) => number): number;

  // ==================== Utility Methods ====================

  /**
   * Gets all keys in the database
   * @param prefix - Optional prefix to filter keys
   * @returns Array of keys
   */
  keys(prefix?: string): string[];

  /**
   * Gets all values in the database
   * @returns Array of values
   */
  values(): any[];

  /**
   * Gets all entries as [key, value] pairs
   * @returns Array of entries
   */
  entries(): [string, any][];

  /**
   * Iterates over all entries
   * @param callback - Callback function
   */
  forEach(callback: (value: any, key: string, data: Record<string, any>) => void): void;

  /**
   * Clears all data from the database
   * @returns Success status
   */
  clear(): boolean;

  /**
   * Gets the number of top-level keys
   * @returns Count of keys
   */
  size(): number;

  /**
   * Counts array items optionally with a filter
   * @param key - The key of the array
   * @param callback - Optional filter function
   * @returns The count
   */
  count<T = any>(key: string, callback?: (value: T, index: number, array: T[]) => boolean): number;

  /**
   * Exports the entire database
   * @returns The database object
   */
  export(): Record<string, any>;

  /**
   * Imports data into the database
   * @param data - Data to import
   * @param merge - Whether to merge with existing data (default: false)
   * @returns Success status
   */
  import(data: Record<string, any>, merge?: boolean): boolean;

  /**
   * Reloads data from the database file
   * @returns Success status
   */
  reload(): boolean;

  // ==================== Query Builder ====================

  /**
   * Creates a query builder for an array
   * @param key - The key of the array
   * @returns Query builder instance
   */
  query<T = any>(key: string): QueryBuilder<T>;

  // ==================== Collection API ====================

  /**
   * Gets or creates a collection
   * @param name - Collection name
   * @returns Collection instance
   */
  collection<T extends Record<string, any> = Record<string, any>>(name: string): Collection<T>;

  // ==================== TTL (Time-To-Live) ====================

  /**
   * Sets a value with TTL
   * @param key - The key to set
   * @param value - The value to store
   * @param ttl - Time to live in milliseconds
   * @returns The stored value
   */
  setWithTTL<T = any>(key: string, value: T, ttl: number): T;

  /**
   * Gets the remaining TTL for a key
   * @param key - The key to check
   * @returns Remaining TTL in ms or null
   */
  getTTL(key: string): number | null;

  /**
   * Removes TTL from a key (makes it persistent)
   * @param key - The key
   * @returns Success status
   */
  persist(key: string): boolean;

  // ==================== Watch/Observer ====================

  /**
   * Watches a key for changes
   * @param key - The key to watch
   * @param callback - Callback on change
   * @returns Unwatch function
   */
  watch<T = any>(key: string, callback: (newValue: T, oldValue: T, key: string) => void): () => void;

  /**
   * Removes all watchers for a key
   * @param key - The key to unwatch
   */
  unwatch(key: string): void;

  // ==================== Transactions ====================

  /**
   * Begins a transaction
   */
  beginTransaction(): void;

  /**
   * Commits the current transaction
   */
  commit(): void;

  /**
   * Rolls back the current transaction
   */
  rollback(): void;

  /**
   * Checks if a transaction is active
   * @returns True if transaction is active
   */
  inTransaction(): boolean;

  // ==================== Backup/Restore ====================

  /**
   * Creates a backup of the database
   * @param backupPath - Optional custom backup path
   * @returns The backup file path
   */
  backup(backupPath?: string): string;

  /**
   * Restores from a backup
   * @param backupPath - Path to the backup file
   * @returns Success status
   */
  restore(backupPath: string): boolean;

  /**
   * Lists all available backups
   * @returns Array of backup file paths
   */
  listBackups(): string[];

  // ==================== Plugin System ====================

  /**
   * Registers a plugin
   * @param plugin - Plugin object with install method
   * @returns This instance for chaining
   */
  use(plugin: DataraPlugin): this;

  // ==================== Cleanup ====================

  /**
   * Closes the database and cleans up resources
   */
  close(): void;

  // ==================== Events ====================

  on(event: 'set', listener: (key: string, value: any, oldValue: any) => void): this;
  on(event: 'delete', listener: (key: string, oldValue: any) => void): this;
  on(event: 'clear', listener: (oldData: Record<string, any>) => void): this;
  on(event: 'save', listener: (data: Record<string, any>) => void): this;
  on(event: 'reload', listener: (data: Record<string, any>) => void): this;
  on(event: 'import', listener: (data: Record<string, any>, merge: boolean) => void): this;
  on(event: 'expire', listener: (key: string) => void): this;
  on(event: 'backup', listener: (path: string) => void): this;
  on(event: 'restore', listener: (path: string) => void): this;
  on(event: 'close', listener: () => void): this;
  on(event: 'transactionBegin', listener: () => void): this;
  on(event: 'transactionCommit', listener: () => void): this;
  on(event: 'transactionRollback', listener: () => void): this;
}

export { Datara };
