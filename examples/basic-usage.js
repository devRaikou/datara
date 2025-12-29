/**
 * Datara v2.0 - Basic Usage Examples
 * This file demonstrates the core features of Datara
 */

const Datara = require('../index.js');

// Initialize database
const db = new Datara('./examples/data/basic-example.json', {
  pretty: true,
  autoSave: true
});

console.log('=== Datara v2.0 Basic Usage Examples ===\n');

// ============================================
// 1. Basic CRUD Operations
// ============================================
console.log('1. Basic CRUD Operations');
console.log('-'.repeat(40));

// Set values
db.set('user.name', 'John Doe');
db.set('user.email', 'john@example.com');
db.set('user.age', 28);
console.log('Set user data:', db.get('user'));

// Get values with default
const nickname = db.get('user.nickname', 'No nickname');
console.log('Get with default:', nickname);

// Check existence
console.log('Has user.name:', db.has('user.name'));
console.log('Has user.phone:', db.has('user.phone'));

// Update with callback
db.update('user.age', (age) => age + 1);
console.log('Updated age:', db.get('user.age'));

// Type checking
console.log('Type of user.age:', db.type('user.age'));
console.log('Type of user.name:', db.type('user.name'));

// Rename key
db.set('temp', 'temporary value');
db.rename('temp', 'renamed');
console.log('Renamed key exists:', db.has('renamed'));

// Clone data
db.clone('user', 'userBackup');
console.log('Cloned user:', db.get('userBackup'));

console.log();

// ============================================
// 2. Array Operations
// ============================================
console.log('2. Array Operations');
console.log('-'.repeat(40));

// Initialize array
db.set('fruits', ['apple', 'banana']);

// Push & Pop
db.push('fruits', 'orange');
db.push('fruits', 'grape');
console.log('After push:', db.get('fruits'));

const popped = db.pop('fruits');
console.log('Popped:', popped);
console.log('After pop:', db.get('fruits'));

// Shift & Unshift
db.unshift('fruits', 'mango', 'kiwi');
console.log('After unshift:', db.get('fruits'));

const shifted = db.shift('fruits');
console.log('Shifted:', shifted);

// Filter (returns filtered, doesn't modify)
const filtered = db.filter('fruits', item => item.length > 4);
console.log('Filtered (length > 4):', filtered);

// Find
const found = db.find('fruits', item => item.startsWith('b'));
console.log('Found (starts with b):', found);

// Some & Every
const hasBanana = db.includes('fruits', 'banana');
console.log('Includes banana:', hasBanana);

const allShort = db.every('fruits', item => item.length < 10);
console.log('All items length < 10:', allShort);

// Unique values
db.push('fruits', 'apple'); // Add duplicate
db.push('fruits', 'banana'); // Add duplicate
console.log('Before unique:', db.get('fruits'));
db.unique('fruits');
console.log('After unique:', db.get('fruits'));

// Sort
db.sort('fruits');
console.log('Sorted:', db.get('fruits'));

console.log();

// ============================================
// 3. Math Operations
// ============================================
console.log('3. Math Operations');
console.log('-'.repeat(40));

db.set('score', 100);
console.log('Initial score:', db.get('score'));

db.increment('score', 10);
console.log('After increment(10):', db.get('score'));

db.decrement('score', 5);
console.log('After decrement(5):', db.get('score'));

db.multiply('score', 2);
console.log('After multiply(2):', db.get('score'));

db.divide('score', 3);
console.log('After divide(3):', db.get('score'));

db.power('score', 2);
console.log('After power(2):', db.get('score'));

// Custom math operation
db.set('value', 16);
db.math('value', (v) => Math.sqrt(v));
console.log('After sqrt:', db.get('value'));

console.log();

// ============================================
// 4. Object Merge
// ============================================
console.log('4. Object Merge');
console.log('-'.repeat(40));

db.set('config', {
  theme: 'dark',
  language: 'en'
});
console.log('Initial config:', db.get('config'));

db.merge('config', {
  language: 'tr',
  notifications: true
});
console.log('After merge:', db.get('config'));

console.log();

// ============================================
// 5. Utility Methods
// ============================================
console.log('5. Utility Methods');
console.log('-'.repeat(40));

console.log('All keys:', db.keys());
console.log('Size:', db.size());

// ForEach
console.log('ForEach entries:');
db.forEach((value, key) => {
  console.log(`  ${key}: ${typeof value}`);
});

// Export data
const exported = db.export();
console.log('Exported data keys:', Object.keys(exported));

console.log();

// ============================================
// 6. Delete and Clear
// ============================================
console.log('6. Delete Operations');
console.log('-'.repeat(40));

// Delete single key
db.delete('renamed');
console.log('Deleted renamed:', !db.has('renamed'));

// Delete nested
db.delete('userBackup');
console.log('Deleted userBackup:', !db.has('userBackup'));

console.log('\n=== Basic Usage Examples Complete ===');

// Cleanup
db.clear();
