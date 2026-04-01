require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');

const categories = [
  'Starters',
  'Main Course — Veg',
  'Main Course — Non-Veg',
  'Breads',
  'Rice & Biryani',
  'Snacks & Fast Food',
  'Desserts',
  'Beverages'
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  for (const name of categories) {
    const exists = await Category.findOne({ name });
    if (!exists) {
      await Category.create({ name });
      console.log(`Added: ${name}`);
    } else {
      console.log(`Already exists: ${name}`);
    }
  }

  console.log('Done!');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
