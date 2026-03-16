const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Role = require('./models/Role');
const Product = require('./models/Product');

require('dotenv').config();

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(async () => {
  console.log('Seeding data...');

  // Create roles
  const adminRole = await Role.findOneAndUpdate(
    { name: 'admin' },
    { name: 'admin', description: 'Administrator' },
    { upsert: true, new: true }
  );

  const modRole = await Role.findOneAndUpdate(
    { name: 'mod' },
    { name: 'mod', description: 'Moderator' },
    { upsert: true, new: true }
  );

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 8);
  await User.findOneAndUpdate(
    { username: 'admin' },
    {
      username: 'admin',
      password: hashedPassword,
      email: 'admin@example.com',
      fullName: 'Administrator',
      status: true,
      role: adminRole._id
    },
    { upsert: true, new: true }
  );

  // Create sample products
  await Product.findOneAndUpdate(
    { name: 'Book 1' },
    { name: 'Book 1', price: 10, stock: 100 },
    { upsert: true, new: true }
  );

  await Product.findOneAndUpdate(
    { name: 'Book 2' },
    { name: 'Book 2', price: 15, stock: 50 },
    { upsert: true, new: true }
  );

  console.log('Seeding completed');
  process.exit();
})
.catch(err => {
  console.log(err);
  process.exit(1);
});