const Datara = require('../index');
const path = require('path');
const fs = require('fs');

console.log('🧪 Testing Datara JSON Database Module\n');

// Test database path
const testDbPath = path.join(__dirname, 'test-database.db.json');

// Clean up before tests
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

let passedTests = 0;
let failedTests = 0;

function test(name, callback) {
  try {
    callback();
    console.log(`✅ ${name}`);
    passedTests++;
  } catch (error) {
    console.log(`❌ ${name}`);
    console.log(`   Error: ${error.message}`);
    failedTests++;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

// Test 1: Create database
test('Create database instance', () => {
  const db = new Datara(testDbPath);
  assert(db !== null, 'Database should be created');
  assert(fs.existsSync(testDbPath), 'Database file should exist');
});

// Test 2: Set and Get
test('Set and get simple values', () => {
  const db = new Datara(testDbPath);
  db.set('name', 'Datara');
  db.set('version', '1.0.0');
  db.set('active', true);
  
  assert(db.get('name') === 'Datara', 'Should get correct string value');
  assert(db.get('version') === '1.0.0', 'Should get correct version');
  assert(db.get('active') === true, 'Should get correct boolean value');
});

// Test 3: Nested objects
test('Set and get nested objects', () => {
  const db = new Datara(testDbPath);
  db.set('user.name', 'devraikou');
  db.set('user.age', 25);
  db.set('user.email', 'dev@example.com');
  
  assert(db.get('user.name') === 'devraikou', 'Should get nested value');
  assert(db.get('user.age') === 25, 'Should get nested number');
  
  const user = db.get('user');
  assert(user.name === 'devraikou', 'Should get entire nested object');
});

// Test 4: Arrays
test('Push and get array values', () => {
  const db = new Datara(testDbPath);
  db.set('items', []);
  db.push('items', 'item1');
  db.push('items', 'item2');
  db.push('items', 'item3');
  
  const items = db.get('items');
  assert(Array.isArray(items), 'Should be an array');
  assert(items.length === 3, 'Array should have 3 items');
  assert(items[0] === 'item1', 'First item should be item1');
});

// Test 5: Has method
test('Check if keys exist', () => {
  const db = new Datara(testDbPath);
  db.set('exists', true);
  
  assert(db.has('exists') === true, 'Should return true for existing key');
  assert(db.has('notexists') === false, 'Should return false for non-existing key');
});

// Test 6: Delete
test('Delete keys', () => {
  const db = new Datara(testDbPath);
  db.set('toDelete', 'value');
  assert(db.has('toDelete') === true, 'Key should exist before delete');
  
  db.delete('toDelete');
  assert(db.has('toDelete') === false, 'Key should not exist after delete');
});

// Test 7: Array operations
test('Array filter, find, and map', () => {
  const db = new Datara(testDbPath);
  db.set('numbers', [1, 2, 3, 4, 5]);
  
  const evens = db.filter('numbers', n => n % 2 === 0);
  assert(evens.length === 2, 'Should filter even numbers');
  
  const found = db.find('numbers', n => n === 3);
  assert(found === 3, 'Should find number 3');
  
  const doubled = db.map('numbers', n => n * 2);
  assert(doubled[0] === 2, 'Should map values correctly');
});

// Test 8: Increment and Decrement
test('Increment and decrement numbers', () => {
  const db = new Datara(testDbPath);
  db.set('counter', 10);
  
  db.increment('counter');
  assert(db.get('counter') === 11, 'Should increment by 1');
  
  db.increment('counter', 5);
  assert(db.get('counter') === 16, 'Should increment by 5');
  
  db.decrement('counter', 3);
  assert(db.get('counter') === 13, 'Should decrement by 3');
});

// Test 9: Keys and Values
test('Get all keys and values', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('key1', 'value1');
  db.set('key2', 'value2');
  
  const keys = db.keys();
  assert(keys.includes('key1'), 'Should include key1');
  assert(keys.includes('key2'), 'Should include key2');
  
  const values = db.values();
  assert(values.includes('value1'), 'Should include value1');
});

// Test 10: Export and Import
test('Export and import data', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('test', 'data');
  
  const exported = db.export();
  assert(exported.test === 'data', 'Exported data should match');
  
  db.clear();
  db.import({ imported: 'value' });
  assert(db.get('imported') === 'value', 'Imported data should be accessible');
});

// Test 11: Size
test('Get database size', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('a', 1);
  db.set('b', 2);
  db.set('c', 3);
  
  assert(db.size() === 3, 'Size should be 3');
});

// Test 12: Default values
test('Get with default values', () => {
  const db = new Datara(testDbPath);
  
  const value = db.get('nonexistent', 'default');
  assert(value === 'default', 'Should return default value');
});

// Test 13: Clear database
test('Clear all data', () => {
  const db = new Datara(testDbPath);
  db.set('data', 'value');
  db.clear();
  
  assert(db.size() === 0, 'Database should be empty after clear');
});

// Test 14: Persistence
test('Data persistence across instances', () => {
  const db1 = new Datara(testDbPath);
  db1.clear();
  db1.set('persistent', 'data');
  
  const db2 = new Datara(testDbPath);
  assert(db2.get('persistent') === 'data', 'Data should persist across instances');
});

// Test 15: Complex nested operations
test('Complex nested data structures', () => {
  const db = new Datara(testDbPath);
  db.clear();
  
  db.set('users', []);
  db.push('users', { id: 1, name: 'Alice', role: 'admin' });
  db.push('users', { id: 2, name: 'Bob', role: 'user' });
  
  const users = db.get('users');
  assert(users.length === 2, 'Should have 2 users');
  
  const admin = db.find('users', u => u.role === 'admin');
  assert(admin.name === 'Alice', 'Should find admin user');
});

// Cleanup
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

console.log(`\n📊 Test Results:`);
console.log(`   Passed: ${passedTests}`);
console.log(`   Failed: ${failedTests}`);
console.log(`   Total: ${passedTests + failedTests}`);

if (failedTests === 0) {
  console.log('\n🎉 All tests passed!');
} else {
  console.log('\n⚠️  Some tests failed!');
  process.exit(1);
}
