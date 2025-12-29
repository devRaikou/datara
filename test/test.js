const Datara = require('../index');
const path = require('path');
const fs = require('fs');

console.log('🧪 Testing Datara JSON Database Module v2.0.0\n');
console.log('='.repeat(60) + '\n');

// Test database path
const testDbPath = path.join(__dirname, 'test-database.db.json');
const encryptedDbPath = path.join(__dirname, 'encrypted-database.db.json');
const compressedDbPath = path.join(__dirname, 'compressed-database.db.json');

// Clean up before tests
[testDbPath, encryptedDbPath, compressedDbPath].forEach(p => {
  if (fs.existsSync(p)) fs.unlinkSync(p);
});

// Clean up backup files
const testDir = __dirname;
fs.readdirSync(testDir).forEach(file => {
  if (file.includes('.backup-')) {
    fs.unlinkSync(path.join(testDir, file));
  }
});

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

async function testAsync(name, callback) {
  try {
    await callback();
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

// ==================== Basic Tests ====================
console.log('📦 Basic Operations\n');

test('Create database instance', () => {
  const db = new Datara(testDbPath);
  assert(db !== null, 'Database should be created');
  assert(fs.existsSync(testDbPath), 'Database file should exist');
  db.close();
});

test('Set and get simple values', () => {
  const db = new Datara(testDbPath);
  db.set('name', 'Datara');
  db.set('version', '2.0.0');
  db.set('active', true);
  
  assert(db.get('name') === 'Datara', 'Should get correct string value');
  assert(db.get('version') === '2.0.0', 'Should get correct version');
  assert(db.get('active') === true, 'Should get correct boolean value');
  db.close();
});

test('Nested objects with dot notation', () => {
  const db = new Datara(testDbPath);
  db.set('user.name', 'devraikou');
  db.set('user.age', 25);
  db.set('user.settings.theme', 'dark');
  
  assert(db.get('user.name') === 'devraikou', 'Should get nested value');
  assert(db.get('user.settings.theme') === 'dark', 'Should get deeply nested value');
  db.close();
});

test('Has method', () => {
  const db = new Datara(testDbPath);
  assert(db.has('user') === true, 'Should return true for existing key');
  assert(db.has('nonexistent') === false, 'Should return false for non-existing key');
  db.close();
});

test('Delete method', () => {
  const db = new Datara(testDbPath);
  db.set('toDelete', 'value');
  assert(db.delete('toDelete') === true, 'Should return true when deleted');
  assert(db.has('toDelete') === false, 'Key should not exist after delete');
  db.close();
});

test('Default values', () => {
  const db = new Datara(testDbPath);
  const value = db.get('nonexistent', 'default');
  assert(value === 'default', 'Should return default value');
  db.close();
});

// ==================== New CRUD Methods ====================
console.log('\n📝 New CRUD Methods\n');

test('Update method with callback', () => {
  const db = new Datara(testDbPath);
  db.set('counter', 10);
  db.update('counter', val => val * 2);
  assert(db.get('counter') === 20, 'Should update value with callback');
  db.close();
});

test('Rename method', () => {
  const db = new Datara(testDbPath);
  db.set('oldName', 'value');
  db.rename('oldName', 'newName');
  assert(db.has('oldName') === false, 'Old key should not exist');
  assert(db.get('newName') === 'value', 'New key should have value');
  db.close();
});

test('Clone method', () => {
  const db = new Datara(testDbPath);
  db.set('original', { data: 'test' });
  db.clone('original', 'copy');
  assert(db.get('copy').data === 'test', 'Cloned value should match');
  db.set('original.data', 'changed');
  assert(db.get('copy').data === 'test', 'Clone should be independent');
  db.close();
});

test('Type method', () => {
  const db = new Datara(testDbPath);
  db.set('str', 'hello');
  db.set('num', 42);
  db.set('arr', [1, 2, 3]);
  db.set('obj', { a: 1 });
  
  assert(db.type('str') === 'string', 'Should detect string');
  assert(db.type('num') === 'number', 'Should detect number');
  assert(db.type('arr') === 'array', 'Should detect array');
  assert(db.type('obj') === 'object', 'Should detect object');
  assert(db.type('nonexistent') === 'undefined', 'Should detect undefined');
  db.close();
});

test('Merge method', () => {
  const db = new Datara(testDbPath);
  db.set('config', { a: 1, b: 2 });
  db.merge('config', { b: 3, c: 4 });
  const config = db.get('config');
  assert(config.a === 1, 'Should keep original values');
  assert(config.b === 3, 'Should override values');
  assert(config.c === 4, 'Should add new values');
  db.close();
});

// ==================== Array Operations ====================
console.log('\n📚 Array Operations\n');

test('Push and basic array operations', () => {
  const db = new Datara(testDbPath);
  db.set('items', []);
  db.push('items', 'a');
  db.push('items', 'b');
  db.push('items', 'c');
  assert(db.get('items').length === 3, 'Should have 3 items');
  db.close();
});

test('Pop method', () => {
  const db = new Datara(testDbPath);
  db.set('stack', [1, 2, 3]);
  const popped = db.pop('stack');
  assert(popped === 3, 'Should pop last element');
  assert(db.get('stack').length === 2, 'Should have 2 items left');
  db.close();
});

test('Shift method', () => {
  const db = new Datara(testDbPath);
  db.set('queue', [1, 2, 3]);
  const shifted = db.shift('queue');
  assert(shifted === 1, 'Should shift first element');
  assert(db.get('queue')[0] === 2, 'First element should now be 2');
  db.close();
});

test('Unshift method', () => {
  const db = new Datara(testDbPath);
  db.set('arr', [2, 3]);
  db.unshift('arr', 0, 1);
  assert(db.get('arr')[0] === 0, 'First element should be 0');
  assert(db.get('arr').length === 4, 'Should have 4 elements');
  db.close();
});

test('Splice method', () => {
  const db = new Datara(testDbPath);
  db.set('arr', [1, 2, 3, 4, 5]);
  const removed = db.splice('arr', 1, 2, 'a', 'b');
  assert(removed.length === 2, 'Should remove 2 elements');
  assert(db.get('arr')[1] === 'a', 'Should insert new elements');
  db.close();
});

test('Filter, Find, Map methods', () => {
  const db = new Datara(testDbPath);
  db.set('numbers', [1, 2, 3, 4, 5]);
  
  const evens = db.filter('numbers', n => n % 2 === 0);
  assert(evens.length === 2, 'Should filter even numbers');
  
  const found = db.find('numbers', n => n === 3);
  assert(found === 3, 'Should find number');
  
  const doubled = db.map('numbers', n => n * 2);
  assert(doubled[0] === 2, 'Should map values');
  db.close();
});

test('Some and Every methods', () => {
  const db = new Datara(testDbPath);
  db.set('nums', [1, 2, 3, 4, 5]);
  
  assert(db.some('nums', n => n > 3) === true, 'Some should be true');
  assert(db.every('nums', n => n > 0) === true, 'Every should be true');
  assert(db.every('nums', n => n > 2) === false, 'Every should be false');
  db.close();
});

test('Reduce method', () => {
  const db = new Datara(testDbPath);
  db.set('nums', [1, 2, 3, 4, 5]);
  const sum = db.reduce('nums', (acc, n) => acc + n, 0);
  assert(sum === 15, 'Should reduce to sum');
  db.close();
});

test('IndexOf and Includes methods', () => {
  const db = new Datara(testDbPath);
  db.set('arr', ['a', 'b', 'c']);
  assert(db.indexOf('arr', 'b') === 1, 'Should find index');
  assert(db.includes('arr', 'c') === true, 'Should include element');
  assert(db.includes('arr', 'd') === false, 'Should not include element');
  db.close();
});

test('Sort and Reverse methods', () => {
  const db = new Datara(testDbPath);
  db.set('nums', [3, 1, 4, 1, 5]);
  db.sort('nums');
  assert(db.get('nums')[0] === 1, 'Should sort ascending');
  
  db.reverse('nums');
  assert(db.get('nums')[0] === 5, 'Should reverse');
  db.close();
});

test('Unique and Pull methods', () => {
  const db = new Datara(testDbPath);
  db.set('arr', [1, 2, 2, 3, 3, 3]);
  db.unique('arr');
  assert(db.get('arr').length === 3, 'Should remove duplicates');
  
  db.pull('arr', 2);
  assert(db.includes('arr', 2) === false, 'Should remove element');
  db.close();
});

test('FindIndex method', () => {
  const db = new Datara(testDbPath);
  db.set('users', [{ id: 1 }, { id: 2 }, { id: 3 }]);
  const index = db.findIndex('users', u => u.id === 2);
  assert(index === 1, 'Should find index of object');
  db.close();
});

test('Flat method', () => {
  const db = new Datara(testDbPath);
  db.set('nested', [[1, 2], [3, 4], [5]]);
  db.flat('nested');
  assert(db.get('nested').length === 5, 'Should flatten array');
  db.close();
});

// ==================== Math Operations ====================
console.log('\n🔢 Math Operations\n');

test('Increment and Decrement', () => {
  const db = new Datara(testDbPath);
  db.set('score', 10);
  db.increment('score');
  assert(db.get('score') === 11, 'Should increment by 1');
  db.increment('score', 5);
  assert(db.get('score') === 16, 'Should increment by 5');
  db.decrement('score', 3);
  assert(db.get('score') === 13, 'Should decrement by 3');
  db.close();
});

test('Add and Subtract', () => {
  const db = new Datara(testDbPath);
  db.set('num', 100);
  db.add('num', 50);
  assert(db.get('num') === 150, 'Should add');
  db.subtract('num', 30);
  assert(db.get('num') === 120, 'Should subtract');
  db.close();
});

test('Multiply and Divide', () => {
  const db = new Datara(testDbPath);
  db.set('num', 10);
  db.multiply('num', 5);
  assert(db.get('num') === 50, 'Should multiply');
  db.divide('num', 2);
  assert(db.get('num') === 25, 'Should divide');
  db.close();
});

test('Modulo and Power', () => {
  const db = new Datara(testDbPath);
  db.set('num', 17);
  db.modulo('num', 5);
  assert(db.get('num') === 2, 'Should apply modulo');
  
  db.set('num', 2);
  db.power('num', 10);
  assert(db.get('num') === 1024, 'Should apply power');
  db.close();
});

test('Custom math operation', () => {
  const db = new Datara(testDbPath);
  db.set('num', 16);
  db.math('num', n => Math.sqrt(n));
  assert(db.get('num') === 4, 'Should apply custom math');
  db.close();
});

// ==================== Utility Methods ====================
console.log('\n🔧 Utility Methods\n');

test('Keys, Values, Entries', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('a', 1);
  db.set('b', 2);
  
  const keys = db.keys();
  assert(keys.includes('a'), 'Should include key a');
  
  const values = db.values();
  assert(values.includes(1), 'Should include value 1');
  
  const entries = db.entries();
  assert(entries.length === 2, 'Should have 2 entries');
  db.close();
});

test('ForEach method', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('a', 1);
  db.set('b', 2);
  
  let sum = 0;
  db.forEach(value => { sum += value; });
  assert(sum === 3, 'Should iterate all values');
  db.close();
});

test('Size and Count', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('a', 1);
  db.set('b', 2);
  assert(db.size() === 2, 'Should return correct size');
  
  db.set('arr', [1, 2, 3, 4, 5]);
  assert(db.count('arr') === 5, 'Should count array items');
  assert(db.count('arr', n => n > 3) === 2, 'Should count with filter');
  db.close();
});

test('Export and Import', () => {
  const db = new Datara(testDbPath);
  db.clear();
  db.set('test', 'data');
  
  const exported = db.export();
  assert(exported.test === 'data', 'Should export correctly');
  
  db.clear();
  db.import({ imported: 'value' });
  assert(db.get('imported') === 'value', 'Should import correctly');
  
  db.import({ merged: 'data' }, true);
  assert(db.get('imported') === 'value', 'Should keep existing data on merge');
  assert(db.get('merged') === 'data', 'Should add new data on merge');
  db.close();
});

// ==================== Query Builder ====================
console.log('\n🔍 Query Builder\n');

test('Query builder basic operations', () => {
  const db = new Datara(testDbPath);
  db.set('users', [
    { name: 'Alice', age: 25, active: true },
    { name: 'Bob', age: 30, active: false },
    { name: 'Charlie', age: 35, active: true },
    { name: 'David', age: 28, active: true }
  ]);
  
  const results = db.query('users')
    .where('age', '>', 25)
    .where('active', '==', true)
    .get();
  
  assert(results.length === 2, 'Should filter correctly');
  db.close();
});

test('Query builder orderBy and limit', () => {
  const db = new Datara(testDbPath);
  const results = db.query('users')
    .orderBy('age', 'desc')
    .limit(2)
    .get();
  
  assert(results[0].age === 35, 'Should order descending');
  assert(results.length === 2, 'Should limit results');
  db.close();
});

test('Query builder first and count', () => {
  const db = new Datara(testDbPath);
  const first = db.query('users')
    .where('active', '==', true)
    .first();
  
  assert(first !== null, 'Should return first result');
  
  const count = db.query('users')
    .where('active', '==', true)
    .count();
  
  assert(count === 3, 'Should count correctly');
  db.close();
});

// ==================== Collection API ====================
console.log('\n📁 Collection API\n');

test('Collection insert and findById', () => {
  const db = new Datara(testDbPath);
  const users = db.collection('usersCollection');
  
  const user = users.insert({ name: 'John', email: 'john@test.com' });
  assert(user._id !== undefined, 'Should have _id');
  assert(user._createdAt !== undefined, 'Should have _createdAt');
  
  const found = users.findById(user._id);
  assert(found.name === 'John', 'Should find by id');
  db.close();
});

test('Collection findOne and findMany', () => {
  const db = new Datara(testDbPath);
  const users = db.collection('usersCollection');
  users.insert({ name: 'Jane', age: 25 });
  users.insert({ name: 'Bob', age: 30 });
  
  const jane = users.findOne({ name: 'Jane' });
  assert(jane !== null, 'Should find one');
  
  const all = users.findMany();
  assert(all.length >= 2, 'Should find many');
  db.close();
});

test('Collection update operations', () => {
  const db = new Datara(testDbPath);
  const users = db.collection('usersCollection');
  
  const user = users.findOne({ name: 'Jane' });
  users.updateById(user._id, { age: 26 });
  
  const updated = users.findById(user._id);
  assert(updated.age === 26, 'Should update by id');
  db.close();
});

test('Collection delete operations', () => {
  const db = new Datara(testDbPath);
  const users = db.collection('usersCollection');
  
  const countBefore = users.count();
  users.deleteOne({ name: 'Bob' });
  const countAfter = users.count();
  
  assert(countAfter === countBefore - 1, 'Should delete one');
  db.close();
});

test('Collection query operators', () => {
  const db = new Datara(testDbPath);
  const products = db.collection('products');
  products.insert({ name: 'A', price: 10 });
  products.insert({ name: 'B', price: 20 });
  products.insert({ name: 'C', price: 30 });
  
  const expensive = products.findMany({ price: { $gt: 15 } });
  assert(expensive.length === 2, 'Should use $gt operator');
  
  const inRange = products.findMany({ price: { $gte: 10, $lte: 20 } });
  assert(inRange.length === 2, 'Should use multiple operators');
  db.close();
});

// ==================== TTL (Time-To-Live) ====================
console.log('\n⏰ TTL (Time-To-Live)\n');

test('Set with TTL', () => {
  const db = new Datara(testDbPath);
  db.setWithTTL('temp', 'value', 10000);
  assert(db.get('temp') === 'value', 'Should set value');
  
  const ttl = db.getTTL('temp');
  assert(ttl !== null && ttl > 0, 'Should have TTL');
  db.close();
});

test('Persist method', () => {
  const db = new Datara(testDbPath);
  db.setWithTTL('persistent', 'value', 5000);
  db.persist('persistent');
  assert(db.getTTL('persistent') === null, 'Should remove TTL');
  db.close();
});

// ==================== Watch/Observer ====================
console.log('\n👀 Watch/Observer\n');

test('Watch and unwatch', () => {
  const db = new Datara(testDbPath);
  let watchedValue = null;
  
  const unwatch = db.watch('watched', (newVal) => {
    watchedValue = newVal;
  });
  
  db.set('watched', 'test');
  assert(watchedValue === 'test', 'Should trigger watcher');
  
  unwatch();
  db.set('watched', 'new');
  assert(watchedValue === 'test', 'Should not trigger after unwatch');
  db.close();
});

// ==================== Transactions ====================
console.log('\n💼 Transactions\n');

test('Transaction commit', () => {
  const db = new Datara(testDbPath);
  db.set('balance', 100);
  
  db.beginTransaction();
  db.set('balance', 150);
  db.commit();
  
  assert(db.get('balance') === 150, 'Should commit changes');
  db.close();
});

test('Transaction rollback', () => {
  const db = new Datara(testDbPath);
  db.set('balance', 100);
  
  db.beginTransaction();
  db.set('balance', 200);
  db.rollback();
  
  assert(db.get('balance') === 100, 'Should rollback changes');
  db.close();
});

test('Transaction state check', () => {
  const db = new Datara(testDbPath);
  assert(db.inTransaction() === false, 'Should not be in transaction');
  
  db.beginTransaction();
  assert(db.inTransaction() === true, 'Should be in transaction');
  
  db.commit();
  assert(db.inTransaction() === false, 'Should not be in transaction after commit');
  db.close();
});

// ==================== Backup/Restore ====================
console.log('\n💾 Backup/Restore\n');

test('Backup and restore', () => {
  const db = new Datara(testDbPath);
  db.set('backupTest', 'original');
  
  const backupPath = db.backup();
  assert(fs.existsSync(backupPath), 'Backup file should exist');
  
  db.set('backupTest', 'modified');
  db.restore(backupPath);
  
  assert(db.get('backupTest') === 'original', 'Should restore from backup');
  db.close();
});

test('List backups', () => {
  const db = new Datara(testDbPath);
  db.backup();
  
  const backups = db.listBackups();
  assert(backups.length > 0, 'Should list backups');
  db.close();
});

// ==================== Events ====================
console.log('\n📡 Events\n');

test('Event emission', () => {
  const db = new Datara(testDbPath);
  let eventFired = false;
  
  db.on('set', () => { eventFired = true; });
  db.set('eventTest', 'value');
  
  assert(eventFired === true, 'Should emit set event');
  db.close();
});

test('Delete event', () => {
  const db = new Datara(testDbPath);
  let deletedKey = null;
  
  db.on('delete', (key) => { deletedKey = key; });
  db.set('toDelete', 'value');
  db.delete('toDelete');
  
  assert(deletedKey === 'toDelete', 'Should emit delete event');
  db.close();
});

// ==================== Encryption ====================
console.log('\n🔐 Encryption\n');

test('Encrypted database', () => {
  const db = new Datara(encryptedDbPath, { encryption: 'my-secret-key' });
  db.set('secret', 'classified');
  db.close();
  
  // Read raw file - should be encrypted
  const content = fs.readFileSync(encryptedDbPath, 'utf8');
  assert(!content.includes('classified'), 'File should be encrypted');
  
  // Re-open with same key
  const db2 = new Datara(encryptedDbPath, { encryption: 'my-secret-key' });
  assert(db2.get('secret') === 'classified', 'Should decrypt correctly');
  db2.close();
});

// ==================== Compression ====================
console.log('\n📦 Compression\n');

test('Compressed database', () => {
  const db = new Datara(compressedDbPath, { compression: true });
  db.set('data', 'This is some test data that should be compressed');
  db.close();
  
  // Re-open
  const db2 = new Datara(compressedDbPath, { compression: true });
  assert(db2.get('data').includes('test data'), 'Should decompress correctly');
  db2.close();
});

// ==================== Schema Validation ====================
console.log('\n✅ Schema Validation\n');

test('Schema validation - valid data', () => {
  const db = new Datara(testDbPath, {
    schema: {
      username: { type: 'string', required: true, minLength: 3 },
      age: { type: 'number', min: 0, max: 150 }
    }
  });
  
  db.set('username', 'john');
  db.set('age', 25);
  assert(db.get('username') === 'john', 'Should accept valid data');
  db.close();
});

test('Schema validation - invalid data', () => {
  const db = new Datara(testDbPath, {
    schema: {
      score: { type: 'number', min: 0 }
    }
  });
  
  let errorThrown = false;
  try {
    db.set('score', 'not a number');
  } catch (e) {
    errorThrown = true;
    assert(e.name === 'ValidationError', 'Should throw ValidationError');
  }
  assert(errorThrown, 'Should throw error for invalid data');
  db.close();
});

// ==================== Plugin System ====================
console.log('\n🔌 Plugin System\n');

test('Plugin registration', () => {
  const db = new Datara(testDbPath);
  
  const timestampPlugin = {
    install(datara) {
      datara.setWithTimestamp = function(key, value) {
        return this.set(key, { value, timestamp: Date.now() });
      };
    }
  };
  
  db.use(timestampPlugin);
  db.setWithTimestamp('pluginTest', 'data');
  
  const result = db.get('pluginTest');
  assert(result.timestamp !== undefined, 'Plugin should work');
  db.close();
});

// ==================== Async Operations ====================
console.log('\n⚡ Async Operations\n');

(async () => {
  await testAsync('Async set and get', async () => {
    const db = new Datara(testDbPath);
    await db.setAsync('asyncKey', 'asyncValue');
    const value = await db.getAsync('asyncKey');
    assert(value === 'asyncValue', 'Should work async');
    db.close();
  });

  await testAsync('Async save', async () => {
    const db = new Datara(testDbPath, { autoSave: false });
    db.set('asyncSave', 'test');
    await db.saveAsync();
    
    const db2 = new Datara(testDbPath);
    assert(db2.get('asyncSave') === 'test', 'Should save async');
    db2.close();
    db.close();
  });

  // ==================== Cleanup ====================
  console.log('\n🧹 Cleanup\n');

  // Clean up test files
  [testDbPath, encryptedDbPath, compressedDbPath].forEach(p => {
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  // Clean up backup files
  fs.readdirSync(testDir).forEach(file => {
    if (file.includes('.backup-')) {
      try {
        fs.unlinkSync(path.join(testDir, file));
      } catch (e) {}
    }
  });

  // ==================== Summary ====================
  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 Test Results: ${passedTests} passed, ${failedTests} failed`);
  console.log(`   Total: ${passedTests + failedTests} tests\n`);
  
  if (failedTests === 0) {
    console.log('🎉 All tests passed!\n');
  } else {
    console.log('⚠️  Some tests failed.\n');
    process.exit(1);
  }
})();
