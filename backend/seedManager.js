const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const Admin = require('./models/Admin');

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  
  const existing = await Admin.findOne({ username: 'manager' });
  if (existing) {
    console.log('Manager account already exists');
    process.exit(0);
  }

  await Admin.create({
    username: 'manager',
    password: await bcrypt.hash('manager123', 12),
    role: 'manager'
  });

  console.log('Manager account created — username: manager, password: manager123');
  process.exit(0);
};

run().catch(err => { console.error(err); process.exit(1); });
