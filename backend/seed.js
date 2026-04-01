const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const Admin = require('./models/Admin');
const Menu = require('./models/Menu');
const Table = require('./models/Table');
const Bill = require('./models/Bill');

const menuItems = [
  // Starters
  { name: 'Veg Seekh Kebab', category: 'Starters', price: 180, isVeg: true, spiceLevel: 'medium', description: 'Minced vegetable kebabs grilled in tandoor', aliases: ['seekh kebab', 'seekh'] },
  { name: 'Paneer Tikka', category: 'Starters', price: 220, isVeg: true, spiceLevel: 'medium', description: 'Cubes of paneer marinated and grilled', aliases: ['paneer tikka', 'paneer'] },
  { name: 'Chicken Tikka', category: 'Starters', price: 260, isVeg: false, spiceLevel: 'hot', description: 'Tender chicken pieces marinated and grilled', aliases: ['chicken tikka', 'tikka'] },
  { name: 'Tandoori Chicken Half', category: 'Starters', price: 320, isVeg: false, spiceLevel: 'hot', description: 'Half chicken marinated in tandoori spices', aliases: ['tandoori chicken', 'tandoori'] },
  { name: 'Samosa', category: 'Starters', price: 60, isVeg: true, spiceLevel: 'mild', description: 'Crispy pastry filled with spiced potatoes', aliases: ['samosa', 'samose'] },
  { name: 'Aloo Tikki', category: 'Starters', price: 80, isVeg: true, spiceLevel: 'medium', description: 'Spiced potato patties fried golden', aliases: ['aloo tikki', 'tikki'] },
  { name: 'Fish Amritsari', category: 'Starters', price: 280, isVeg: false, spiceLevel: 'hot', description: 'Spiced fish fillets fried Amritsari style', aliases: ['fish amritsari', 'fish fry', 'fish'] },
  
  // Main Course - Veg
  { name: 'Dal Makhani', category: 'Main Course — Veg', price: 200, isVeg: true, spiceLevel: 'mild', description: 'Creamy black lentils cooked overnight', aliases: ['dal makhani', 'dal', 'daal'] },
  { name: 'Paneer Butter Masala', category: 'Main Course — Veg', price: 240, isVeg: true, spiceLevel: 'medium', description: 'Soft paneer cubes in rich butter gravy', aliases: ['paneer butter masala', 'paneer masala', 'butter paneer'] },
  { name: 'Palak Paneer', category: 'Main Course — Veg', price: 220, isVeg: true, spiceLevel: 'mild', description: 'Paneer in creamy spinach gravy', aliases: ['palak paneer', 'palak'] },
  { name: 'Shahi Paneer', category: 'Main Course — Veg', price: 250, isVeg: true, spiceLevel: 'mild', description: 'Royal style paneer in creamy gravy', aliases: ['shahi paneer', 'shahi'] },
  { name: 'Chana Masala', category: 'Main Course — Veg', price: 180, isVeg: true, spiceLevel: 'medium', description: 'Spiced chickpeas in tangy gravy', aliases: ['chana masala', 'chana', 'chole'] },
  { name: 'Aloo Gobi', category: 'Main Course — Veg', price: 160, isVeg: true, spiceLevel: 'mild', description: 'Potatoes and cauliflower in spiced gravy', aliases: ['aloo gobi', 'gobi'] },
  { name: 'Mix Veg', category: 'Main Course — Veg', price: 170, isVeg: true, spiceLevel: 'mild', description: 'Mixed vegetables in creamy gravy', aliases: ['mix veg', 'mixed veg'] },
  
  // Main Course - Non-Veg
  { name: 'Butter Chicken', category: 'Main Course — Non-Veg', price: 300, isVeg: false, spiceLevel: 'medium', description: 'Tender chicken in rich butter tomato gravy', aliases: ['butter chicken', 'murgh makhani', 'makhani'] },
  { name: 'Chicken Curry', category: 'Main Course — Non-Veg', price: 260, isVeg: false, spiceLevel: 'hot', description: 'Spicy chicken curry with onions', aliases: ['chicken curry', 'curry'] },
  { name: 'Mutton Rogan Josh', category: 'Main Course — Non-Veg', price: 380, isVeg: false, spiceLevel: 'hot', description: 'Kashmiri style mutton in red gravy', aliases: ['rogan josh', 'mutton', 'rogan'] },
  { name: 'Mutton Keema', category: 'Main Course — Non-Veg', price: 340, isVeg: false, spiceLevel: 'hot', description: 'Spiced minced mutton curry', aliases: ['keema', 'mutton keema'] },
  { name: 'Prawn Masala', category: 'Main Course — Non-Veg', price: 360, isVeg: false, spiceLevel: 'hot', description: 'Prawns in spicy masala gravy', aliases: ['prawn masala', 'prawn', 'jhinga'] },
  { name: 'Fish Curry', category: 'Main Course — Non-Veg', price: 300, isVeg: false, spiceLevel: 'medium', description: 'Fish in tangy coconut curry', aliases: ['fish curry', 'fish'] },
  
  // Breads
  { name: 'Butter Naan', category: 'Breads', price: 40, isVeg: true, spiceLevel: 'mild', description: 'Soft leavened bread with butter', aliases: ['naan', 'butter naan'] },
  { name: 'Garlic Naan', category: 'Breads', price: 50, isVeg: true, spiceLevel: 'mild', description: 'Naan topped with garlic and butter', aliases: ['garlic naan', 'garlic'] },
  { name: 'Tandoori Roti', category: 'Breads', price: 30, isVeg: true, spiceLevel: 'mild', description: 'Whole wheat bread cooked in tandoor', aliases: ['roti', 'tandoori roti'] },
  { name: 'Paratha', category: 'Breads', price: 50, isVeg: true, spiceLevel: 'mild', description: 'Flaky layered bread with ghee', aliases: ['paratha', 'parantha'] },
  { name: 'Puri (2 pcs)', category: 'Breads', price: 40, isVeg: true, spiceLevel: 'mild', description: 'Puffed fried bread', aliases: ['puri', 'poori'] },
  
  // Rice & Biryani
  { name: 'Veg Biryani', category: 'Rice & Biryani', price: 220, isVeg: true, spiceLevel: 'medium', description: 'Fragrant rice with mixed vegetables', aliases: ['veg biryani', 'biryani'] },
  { name: 'Chicken Biryani', category: 'Rice & Biryani', price: 300, isVeg: false, spiceLevel: 'medium', description: 'Aromatic rice with spiced chicken', aliases: ['chicken biryani', 'biryani', 'biriyani'] },
  { name: 'Mutton Biryani', category: 'Rice & Biryani', price: 380, isVeg: false, spiceLevel: 'hot', description: 'Dum cooked rice with tender mutton', aliases: ['mutton biryani', 'mutton biryani'] },
  { name: 'Jeera Rice', category: 'Rice & Biryani', price: 120, isVeg: true, spiceLevel: 'mild', description: 'Basmati rice tempered with cumin', aliases: ['jeera rice', 'rice', 'chawal'] },
  { name: 'Veg Pulao', category: 'Rice & Biryani', price: 150, isVeg: true, spiceLevel: 'mild', description: 'Rice cooked with vegetables and spices', aliases: ['pulao', 'veg pulao'] },
  
  // Snacks & Fast Food
  { name: 'Veg Burger', category: 'Snacks & Fast Food', price: 120, isVeg: true, spiceLevel: 'mild', description: 'Vegetable patty in burger bun', aliases: ['veg burger', 'burger'] },
  { name: 'Chicken Burger', category: 'Snacks & Fast Food', price: 160, isVeg: false, spiceLevel: 'medium', description: 'Grilled chicken patty burger', aliases: ['chicken burger', 'burger'] },
  { name: 'French Fries', category: 'Snacks & Fast Food', price: 100, isVeg: true, spiceLevel: 'mild', description: 'Crispy golden potato fries', aliases: ['fries', 'french fries'] },
  { name: 'Veg Sandwich', category: 'Snacks & Fast Food', price: 100, isVeg: true, spiceLevel: 'mild', description: 'Grilled vegetable sandwich', aliases: ['sandwich', 'veg sandwich'] },
  { name: 'Pav Bhaji', category: 'Snacks & Fast Food', price: 130, isVeg: true, spiceLevel: 'medium', description: 'Spiced vegetable curry with buttered pav', aliases: ['pav bhaji', 'bhaji'] },
  
  // Desserts
  { name: 'Gulab Jamun (2 pcs)', category: 'Desserts', price: 80, isVeg: true, spiceLevel: 'mild', description: 'Soft milk dumplings in sugar syrup', aliases: ['gulab jamun', 'gulab'] },
  { name: 'Rasmalai', category: 'Desserts', price: 100, isVeg: true, spiceLevel: 'mild', description: 'Soft paneer dumplings in saffron milk', aliases: ['rasmalai', 'ras malai'] },
  { name: 'Gajar Halwa', category: 'Desserts', price: 90, isVeg: true, spiceLevel: 'mild', description: 'Sweet carrot pudding with nuts', aliases: ['gajar halwa', 'halwa', 'carrot halwa'] },
  { name: 'Kulfi', category: 'Desserts', price: 80, isVeg: true, spiceLevel: 'mild', description: 'Traditional Indian ice cream', aliases: ['kulfi', 'mango kulfi'] },
  { name: 'Ice Cream (2 scoops)', category: 'Desserts', price: 100, isVeg: true, spiceLevel: 'mild', description: 'Premium vanilla ice cream', aliases: ['ice cream', 'icecream', 'kulfi'] },
  
  // Beverages
  { name: 'Masala Chai', category: 'Beverages', price: 30, isVeg: true, spiceLevel: 'mild', description: 'Spiced Indian tea with milk', aliases: ['chai', 'tea', 'cha', 'chaa', 'masala chai'] },
  { name: 'Cold Coffee', category: 'Beverages', price: 90, isVeg: true, spiceLevel: 'mild', description: 'Chilled coffee with ice cream', aliases: ['cold coffee', 'coffee'] },
  { name: 'Mango Lassi', category: 'Beverages', price: 80, isVeg: true, spiceLevel: 'mild', description: 'Sweet mango yogurt drink', aliases: ['mango lassi', 'lassi', 'mango'] },
  { name: 'Sweet Lassi', category: 'Beverages', price: 60, isVeg: true, spiceLevel: 'mild', description: 'Sweet yogurt drink', aliases: ['sweet lassi', 'lassi'] },
  { name: 'Fresh Lime Soda', category: 'Beverages', price: 60, isVeg: true, spiceLevel: 'mild', description: 'Refreshing lime soda', aliases: ['lime soda', 'fresh lime', 'nimbu soda'] },
  { name: 'Coke / Pepsi', category: 'Beverages', price: 50, isVeg: true, spiceLevel: 'mild', description: 'Cola soft drink', aliases: ['coke', 'cola', 'pepsi', 'cold drink'] },
  { name: 'Mineral Water', category: 'Beverages', price: 30, isVeg: true, spiceLevel: 'mild', description: 'Packaged drinking water', aliases: ['water', 'paani', 'mineral water'] },
  { name: 'Fresh Juice', category: 'Beverages', price: 80, isVeg: true, spiceLevel: 'mild', description: 'Fresh seasonal fruit juice', aliases: ['juice', 'fresh juice'] }
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Admin.deleteMany({});
    await Menu.deleteMany({});
    await Table.deleteMany({});
    await Bill.deleteMany({});
    console.log('Cleared existing data');

    // Create admins
    const admins = [
      { username: 'admin', password: await bcrypt.hash('admin123', 12), role: 'admin' },
    ];
    
    for (const adminData of admins) {
      await Admin.create(adminData);
    }
    console.log('Created admin accounts');

    // Create menu items
    await Menu.create(menuItems);
    console.log(`Created ${menuItems.length} menu items`);

    // Create tables
    const tables = [];
    for (let i = 1; i <= 4; i++) {
      tables.push({ tableNumber: i, capacity: 2 });
    }
    for (let i = 5; i <= 8; i++) {
      tables.push({ tableNumber: i, capacity: 4 });
    }
    for (let i = 9; i <= 10; i++) {
      tables.push({ tableNumber: i, capacity: 6 });
    }
    
    await Table.create(tables);
    console.log('Created 10 tables');

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
