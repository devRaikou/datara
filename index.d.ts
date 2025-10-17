/**
 * Datara - Modern JSON Database Module
 * @author devraikou
 */

export interface DataraOptions {
  /** Automatically save after each operation (default: true) */
  autoSave?: boolean;
  /** Pretty print JSON (default: true) */
  pretty?: boolean;
  /** Indentation size for pretty print (default: 2) */
  indentSize?: number;
}

export default class Datara {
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

  /**
   * Saves data to the database file
   * @returns Success status
   */
  save(): boolean;

  /**
   * Sets a value in the database
   * @param key - The key to set (supports dot notation for nested objects)
   * @param value - The value to store
   * @returns The stored value
   */
  set<T = any>(key: string, value: T): T;

  /**
   * Gets a value from the database
   * @param key - The key to retrieve (supports dot notation for nested objects)
   * @param defaultValue - Default value if key doesn't exist
   * @returns The retrieved value or default value
   */
  get<T = any>(key?: string, defaultValue?: T): T;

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
   * Pushes a value to an array in the database
   * @param key - The key of the array
   * @param value - The value to push
   * @returns The new length of the array
   */
  push<T = any>(key: string, value: T): number;

  /**
   * Filters array items in the database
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
   * Maps array items in the database
   * @param key - The key of the array
   * @param callback - Map function
   * @returns Mapped array
   */
  map<T = any, U = any>(key: string, callback: (value: T, index: number, array: T[]) => U): U[];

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
   * Reloads data from the database file
   * @returns Success status
   */
  reload(): boolean;
}
