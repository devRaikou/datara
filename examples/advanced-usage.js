/**
 * Datara v2.0 - Advanced Usage Examples
 * This file demonstrates advanced features like encryption, 
 * compression, transactions, TTL, events, and more
 */

const Datara = require('../index.js');
const path = require('path');

console.log('=== Datara v2.0 Advanced Usage Examples ===\n');

// ============================================
// 1. Encryption
// ============================================
console.log('1. Encryption');
console.log('-'.repeat(40));

const encryptedDb = new Datara('./examples/data/encrypted.json', {
  encryption: 'my-super-secret-key-123',
  pretty: false
});

encryptedDb.set('secret', {
  apiKey: 'sk-1234567890',
  password: 'super-secure-password'
});
console.log('Stored encrypted data');
console.log('Retrieved:', encryptedDb.get('secret'));

encryptedDb.clear();
console.log();

// ============================================
// 2. Compression
// ============================================
console.log('2. Compression');
console.log('-'.repeat(40));

const compressedDb = new Datara('./examples/data/compressed.json', {
  compression: true
});

// Store large data
const largeData = Array.from({ length: 100 }, (_, i) => ({
  id: i,
  name: `Item ${i}`,
  description: 'Lorem ipsum dolor sit amet '.repeat(10)
}));

compressedDb.set('items', largeData);
console.log('Stored 100 items with compression');
console.log('First item:', compressedDb.get('items')[0]);

compressedDb.clear();
console.log();

// ============================================
// 3. Schema Validation
// ============================================
console.log('3. Schema Validation');
console.log('-'.repeat(40));

const validatedDb = new Datara('./examples/data/validated.json', {
  schema: {
    user: {
      type: 'object',
      required: true
    },
    age: {
      type: 'number',
      min: 0,
      max: 150
    },
    email: {
      type: 'string',
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    role: {
      type: 'string',
      enum: ['admin', 'user', 'guest']
    }
  }
});

// Valid data
validatedDb.set('user', { name: 'John' });
validatedDb.set('age', 25);
validatedDb.set('email', 'john@example.com');
validatedDb.set('role', 'admin');
console.log('Valid data stored successfully');

// Try invalid data
try {
  validatedDb.set('age', 200);
} catch (error) {
  console.log('Validation error (age > 150):', error.message);
}

try {
  validatedDb.set('email', 'invalid-email');
} catch (error) {
  console.log('Validation error (invalid email):', error.message);
}

try {
  validatedDb.set('role', 'superadmin');
} catch (error) {
  console.log('Validation error (invalid role):', error.message);
}

validatedDb.clear();
console.log();

// ============================================
// 4. TTL (Time-To-Live)
// ============================================
console.log('4. TTL (Time-To-Live)');
console.log('-'.repeat(40));

const ttlDb = new Datara('./examples/data/ttl.json');

// Set data with 3 second TTL
ttlDb.setWithTTL('session', { userId: 123, token: 'abc' }, 3000);
console.log('Session stored with 3s TTL');
console.log('Session data:', ttlDb.get('session'));
console.log('TTL remaining:', ttlDb.getTTL('session'), 'ms');

// Listen for expiration
ttlDb.on('expire', (key) => {
  console.log(`Key "${key}" has expired!`);
});

// Persist (remove TTL)
ttlDb.setWithTTL('persistMe', 'temporary', 1000);
ttlDb.persist('persistMe');
console.log('Persisted key (TTL removed):', ttlDb.getTTL('persistMe'));

ttlDb.clear();
console.log();

// ============================================
// 5. Watch/Observer Pattern
// ============================================
console.log('5. Watch/Observer Pattern');
console.log('-'.repeat(40));

const watchDb = new Datara('./examples/data/watch.json');

// Watch for changes
const unwatch = watchDb.watch('settings', (newValue, oldValue, key) => {
  console.log(`[Watch] ${key} changed:`);
  console.log(`  Old: ${JSON.stringify(oldValue)}`);
  console.log(`  New: ${JSON.stringify(newValue)}`);
});

watchDb.set('settings', { theme: 'dark' });
watchDb.set('settings', { theme: 'light' });
watchDb.set('settings.language', 'tr');

// Stop watching
unwatch();
console.log('Unsubscribed from watch');

watchDb.clear();
console.log();

// ============================================
// 6. Transactions
// ============================================
console.log('6. Transactions');
console.log('-'.repeat(40));

const txDb = new Datara('./examples/data/transaction.json');

// Successful transaction
txDb.set('balance', 1000);
console.log('Initial balance:', txDb.get('balance'));

txDb.beginTransaction();
console.log('Transaction started');

txDb.set('balance', 500);
txDb.set('lastTransaction', 'withdraw');
console.log('During transaction:', txDb.get('balance'));

txDb.commit();
console.log('Transaction committed');
console.log('After commit:', txDb.get('balance'));

// Rollback transaction
txDb.set('balance', 500);
console.log('\nBefore rollback test:', txDb.get('balance'));

txDb.beginTransaction();
txDb.set('balance', 0);
console.log('During failed transaction:', txDb.get('balance'));

txDb.rollback();
console.log('Transaction rolled back');
console.log('After rollback:', txDb.get('balance'));

txDb.clear();
console.log();

// ============================================
// 7. Query Builder
// ============================================
console.log('7. Query Builder');
console.log('-'.repeat(40));

const queryDb = new Datara('./examples/data/query.json');

// Sample data
queryDb.set('products', [
  { name: 'Laptop', price: 1200, category: 'electronics', stock: 15 },
  { name: 'Phone', price: 800, category: 'electronics', stock: 50 },
  { name: 'Tablet', price: 500, category: 'electronics', stock: 30 },
  { name: 'Chair', price: 150, category: 'furniture', stock: 100 },
  { name: 'Desk', price: 300, category: 'furniture', stock: 25 },
  { name: 'Book', price: 20, category: 'books', stock: 200 }
]);

// Query with conditions
const expensiveElectronics = queryDb.query('products')
  .where('category', '==', 'electronics')
  .where('price', '>', 600)
  .orderBy('price', 'desc')
  .get();

console.log('Expensive electronics (>$600):');
expensiveElectronics.forEach(p => console.log(`  - ${p.name}: $${p.price}`));

// With limit and skip
const paginated = queryDb.query('products')
  .orderBy('price', 'asc')
  .skip(1)
  .limit(3)
  .get();

console.log('\nPaginated (skip 1, limit 3):');
paginated.forEach(p => console.log(`  - ${p.name}: $${p.price}`));

// First match
const cheapest = queryDb.query('products')
  .orderBy('price', 'asc')
  .first();
console.log('\nCheapest product:', cheapest.name);

// Count
const electronicsCount = queryDb.query('products')
  .where('category', '==', 'electronics')
  .count();
console.log('Electronics count:', electronicsCount);

queryDb.clear();
console.log();

// ============================================
// 8. Events
// ============================================
console.log('8. Events');
console.log('-'.repeat(40));

const eventDb = new Datara('./examples/data/events.json');

eventDb.on('set', (key, value) => {
  console.log(`[EVENT] Set: ${key}`);
});

eventDb.on('delete', (key) => {
  console.log(`[EVENT] Delete: ${key}`);
});

eventDb.on('save', () => {
  console.log('[EVENT] Database saved');
});

eventDb.set('test', 'value');
eventDb.delete('test');

eventDb.removeAllListeners();
eventDb.clear();
console.log();

// ============================================
// 9. Backup & Restore
// ============================================
console.log('9. Backup & Restore');
console.log('-'.repeat(40));

const backupDb = new Datara('./examples/data/backup.json');

backupDb.set('important', 'original data');
console.log('Original data:', backupDb.get('important'));

// Create backup
const backupPath = backupDb.backup();
console.log('Backup created:', path.basename(backupPath));

// Modify data
backupDb.set('important', 'modified data');
console.log('Modified data:', backupDb.get('important'));

// Restore from backup
backupDb.restore(backupPath);
console.log('After restore:', backupDb.get('important'));

// List backups
const backups = backupDb.listBackups();
console.log('Available backups:', backups.length);

// Cleanup backup file
const fs = require('fs');
try { fs.unlinkSync(backupPath); } catch(e) {}

backupDb.clear();
console.log();

// ============================================
// 10. Plugin System
// ============================================
console.log('10. Plugin System');
console.log('-'.repeat(40));

// Create a custom plugin
const timestampPlugin = {
  name: 'timestamp',
  install(db) {
    // Add custom method
    db.setWithTimestamp = function(key, value) {
      this.set(key, {
        data: value,
        timestamp: Date.now(),
        formatted: new Date().toISOString()
      });
    };
    console.log('Timestamp plugin installed!');
  }
};

const pluginDb = new Datara('./examples/data/plugin.json');
pluginDb.use(timestampPlugin);

pluginDb.setWithTimestamp('myData', { message: 'Hello World' });
console.log('Data with timestamp:', pluginDb.get('myData'));

pluginDb.clear();
console.log();

console.log('=== Advanced Usage Examples Complete ===');
