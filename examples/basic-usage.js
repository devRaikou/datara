const Datara = require('../index');
const path = require('path');

console.log('📚 Datara Basic Usage Examples\n');

// Create a new database instance
const db = new Datara(path.join(__dirname, 'data', 'mydb.json'));

console.log('1️⃣  Simple Key-Value Storage:');
db.set('appName', 'Datara Demo');
db.set('version', '1.0.0');
db.set('isActive', true);
console.log('   App Name:', db.get('appName'));
console.log('   Version:', db.get('version'));
console.log('   Is Active:', db.get('isActive'));

console.log('\n2️⃣  Nested Objects (Dot Notation):');
db.set('user.name', 'devraikou');
db.set('user.email', 'dev@example.com');
db.set('user.settings.theme', 'dark');
db.set('user.settings.notifications', true);
console.log('   User:', JSON.stringify(db.get('user'), null, 2));

console.log('\n3️⃣  Working with Arrays:');
db.set('todos', []);
db.push('todos', { id: 1, text: 'Learn Datara', completed: false });
db.push('todos', { id: 2, text: 'Build an app', completed: false });
db.push('todos', { id: 3, text: 'Deploy to production', completed: false });
console.log('   Todos:', JSON.stringify(db.get('todos'), null, 2));

console.log('\n4️⃣  Array Operations:');
// Filter completed todos
const completed = db.filter('todos', todo => todo.completed === false);
console.log('   Incomplete todos:', completed.length);

// Find specific todo
const foundTodo = db.find('todos', todo => todo.id === 2);
console.log('   Found todo:', foundTodo);

// Map todo texts
const todoTexts = db.map('todos', todo => todo.text);
console.log('   Todo texts:', todoTexts);

console.log('\n5️⃣  Increment/Decrement:');
db.set('pageViews', 0);
db.increment('pageViews');
db.increment('pageViews', 5);
console.log('   Page views:', db.get('pageViews'));
db.decrement('pageViews', 2);
console.log('   After decrement:', db.get('pageViews'));

console.log('\n6️⃣  Check Existence:');
console.log('   Has "user"?', db.has('user'));
console.log('   Has "nonexistent"?', db.has('nonexistent'));

console.log('\n7️⃣  Get All Keys:');
const allKeys = db.keys();
console.log('   All keys:', allKeys.slice(0, 10)); // Show first 10

console.log('\n8️⃣  Database Info:');
console.log('   Database size:', db.size(), 'top-level keys');
console.log('   Database path:', db.dbPath);

console.log('\n9️⃣  Export/Import:');
const exported = db.export();
console.log('   Exported data sample:', Object.keys(exported));

// Create another database and import
const db2 = new Datara(path.join(__dirname, 'data', 'backup.json'));
db2.import(exported);
console.log('   Data imported to backup database');

console.log('\n🔟 Delete Operation:');
db.set('tempData', 'This will be deleted');
console.log('   Before delete:', db.has('tempData'));
db.delete('tempData');
console.log('   After delete:', db.has('tempData'));

console.log('\n✨ Usage Examples Completed!\n');
console.log('💡 Tips:');
console.log('   - Use dot notation for nested objects: db.set("a.b.c", value)');
console.log('   - Arrays support push, filter, find, and map operations');
console.log('   - Data is automatically saved by default (autoSave: true)');
console.log('   - TypeScript definitions included for better IDE support');
