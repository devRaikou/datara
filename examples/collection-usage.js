/**
 * Datara v2.0 - Collection API Examples
 * This file demonstrates MongoDB-like Collection operations
 */

const Datara = require('../index.js');

console.log('=== Datara v2.0 Collection API Examples ===\n');

const db = new Datara('./examples/data/collection.json');

// ============================================
// 1. Creating and Using Collections
// ============================================
console.log('1. Creating Collections');
console.log('-'.repeat(40));

const users = db.collection('users');
const products = db.collection('products');

console.log('Collections created: users, products');
console.log();

// ============================================
// 2. Insert Operations
// ============================================
console.log('2. Insert Operations');
console.log('-'.repeat(40));

// Insert single document
const user1 = users.insert({
  name: 'John Doe',
  email: 'john@example.com',
  age: 28,
  role: 'admin'
});
console.log('Inserted user:', user1);

// Insert multiple documents
const newUsers = users.insertMany([
  { name: 'Jane Smith', email: 'jane@example.com', age: 25, role: 'user' },
  { name: 'Bob Wilson', email: 'bob@example.com', age: 35, role: 'user' },
  { name: 'Alice Brown', email: 'alice@example.com', age: 30, role: 'moderator' },
  { name: 'Charlie Davis', email: 'charlie@example.com', age: 22, role: 'user' }
]);
console.log(`Inserted ${newUsers.length} more users`);

// Insert products
products.insertMany([
  { name: 'Laptop', price: 1200, category: 'electronics', inStock: true },
  { name: 'Phone', price: 800, category: 'electronics', inStock: true },
  { name: 'Tablet', price: 500, category: 'electronics', inStock: false },
  { name: 'Headphones', price: 150, category: 'electronics', inStock: true },
  { name: 'Keyboard', price: 100, category: 'accessories', inStock: true }
]);
console.log('Inserted 5 products');
console.log();

// ============================================
// 3. Find Operations
// ============================================
console.log('3. Find Operations');
console.log('-'.repeat(40));

// Find by ID
const foundUser = users.findById(user1._id);
console.log('Find by ID:', foundUser.name);

// Find one by query
const admin = users.findOne({ role: 'admin' });
console.log('Find admin:', admin.name);

// Find many (all)
const allUsers = users.findMany();
console.log('All users count:', allUsers.length);

// Find many with query
const regularUsers = users.findMany({ role: 'user' });
console.log('Regular users:', regularUsers.map(u => u.name));

// Find with comparison operators
const olderUsers = users.findMany({ age: { $gte: 28 } });
console.log('Users age >= 28:', olderUsers.map(u => `${u.name} (${u.age})`));

// Find with $in operator
const specificRoles = users.findMany({ role: { $in: ['admin', 'moderator'] } });
console.log('Admins & Moderators:', specificRoles.map(u => u.name));

// Find with $regex
const emailPattern = users.findMany({ email: { $regex: 'example.com' } });
console.log('Users with example.com email:', emailPattern.length);

console.log();

// ============================================
// 4. Update Operations
// ============================================
console.log('4. Update Operations');
console.log('-'.repeat(40));

// Update by ID
const updatedUser = users.updateById(user1._id, { age: 29 });
console.log('Updated user age:', updatedUser.age);

// Update one by query
const updatedJane = users.updateOne(
  { email: 'jane@example.com' },
  { role: 'moderator', verified: true }
);
console.log('Jane updated:', updatedJane.role, updatedJane.verified);

// Update many
const updatedProducts = products.updateMany(
  { category: 'electronics' },
  { onSale: true }
);
console.log('Updated products count:', updatedProducts.length);

console.log();

// ============================================
// 5. Delete Operations
// ============================================
console.log('5. Delete Operations');
console.log('-'.repeat(40));

// Add a temporary user
const tempUser = users.insert({ name: 'Temp User', email: 'temp@test.com', role: 'guest' });
console.log('Before delete - Users count:', users.count());

// Delete by ID
const deleted = users.deleteById(tempUser._id);
console.log('Deleted by ID:', deleted);

// Delete one by query
users.insert({ name: 'Another Temp', email: 'temp2@test.com', role: 'guest' });
const deletedOne = users.deleteOne({ role: 'guest' });
console.log('Deleted one guest:', deletedOne);

// Delete many
users.insertMany([
  { name: 'Test 1', role: 'test' },
  { name: 'Test 2', role: 'test' },
  { name: 'Test 3', role: 'test' }
]);
const deletedCount = users.deleteMany({ role: 'test' });
console.log('Deleted test users:', deletedCount);

console.log('After deletes - Users count:', users.count());
console.log();

// ============================================
// 6. Count & Query Examples
// ============================================
console.log('6. Count & Query Examples');
console.log('-'.repeat(40));

console.log('Total users:', users.count());
console.log('Total products:', products.count());
console.log('Electronics:', products.count({ category: 'electronics' }));
console.log('In stock:', products.count({ inStock: true }));
console.log('On sale electronics:', products.count({ category: 'electronics', onSale: true }));

console.log();

// ============================================
// 7. Advanced Query Operators
// ============================================
console.log('7. Advanced Query Operators');
console.log('-'.repeat(40));

// $gt, $lt, $gte, $lte
const midPriced = products.findMany({
  price: { $gte: 200, $lte: 1000 }
});
console.log('Products $200-$1000:', midPriced.map(p => `${p.name} ($${p.price})`));

// $ne (not equal)
const notAccessories = products.findMany({
  category: { $ne: 'accessories' }
});
console.log('Not accessories:', notAccessories.map(p => p.name));

// $nin (not in)
const notElectronics = products.findMany({
  category: { $nin: ['electronics'] }
});
console.log('Not electronics:', notElectronics.map(p => p.name));

// $exists
products.updateOne({ name: 'Laptop' }, { discount: 10 });
const withDiscount = products.findMany({
  discount: { $exists: true }
});
console.log('With discount:', withDiscount.map(p => p.name));

console.log();

// ============================================
// 8. Working with Multiple Collections
// ============================================
console.log('8. Working with Multiple Collections');
console.log('-'.repeat(40));

// Create orders collection
const orders = db.collection('orders');

// Create an order referencing user
const adminUser = users.findOne({ role: 'admin' });
const laptop = products.findOne({ name: 'Laptop' });

orders.insert({
  userId: adminUser._id,
  productId: laptop._id,
  quantity: 1,
  total: laptop.price,
  status: 'pending'
});

console.log('Order created!');
console.log('Orders count:', orders.count());

// "Join" data manually
const order = orders.findOne({});
const orderUser = users.findById(order.userId);
const orderProduct = products.findById(order.productId);

console.log('Order details:');
console.log(`  Customer: ${orderUser.name}`);
console.log(`  Product: ${orderProduct.name}`);
console.log(`  Total: $${order.total}`);

console.log();

// ============================================
// 9. Drop Collection
// ============================================
console.log('9. Cleanup');
console.log('-'.repeat(40));

console.log('Dropping orders collection...');
orders.drop();
console.log('Orders collection dropped');

// Clean up
db.clear();
console.log('Database cleared');

console.log('\n=== Collection API Examples Complete ===');
