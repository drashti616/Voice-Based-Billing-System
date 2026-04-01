const express = require('express');
const mongoose = require('mongoose');
const socketIo = require('socket.io');
const http = require('http');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ["GET", "POST"],
    credentials: false,
    transports: ['websocket', 'polling'] // allow websocket upgrade for speed
  }
});

// Middleware
app.use(cors({ origin: '*', credentials: false }));
app.use(express.json());

// ngrok browser warning bypass + CORS headers for preflight
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,ngrok-skip-browser-warning');
  res.setHeader('ngrok-skip-browser-warning', 'true');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Models
const Admin = require('./models/Admin');
const Menu = require('./models/Menu');
const Table = require('./models/Table');
const Bill = require('./models/Bill');
const Category = require('./models/Category');
const Waiter = require('./models/Waiter');
const VoiceService = require('./services/voiceService');

// Initialize Voice Service
const voiceService = new VoiceService(io, server);

// Track connected waiters: socketId -> { waiterId, name }
const connectedWaiters = new Map();

const broadcastWaiterStatus = () => {
  io.emit('waiterStatusUpdate', Array.from(connectedWaiters.values()));
};

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Waiter announces themselves when they load the page
  socket.on('waiterConnected', async ({ waiterId, name }) => {
    console.log(`[waiterConnected] socket=${socket.id} waiterId=${waiterId} name=${name}`);
    connectedWaiters.set(socket.id, { waiterId: String(waiterId), name });
    broadcastWaiterStatus();
  });

  // Any client (manager/admin) can request current status
  socket.on('getWaiterStatus', () => {
    socket.emit('waiterStatusUpdate', Array.from(connectedWaiters.values()));
  });

  // Waiter button toggles command mode directly
  socket.on('setCommandMode', ({ active }) => {
    socket.emit('commandModeChanged', { active });
    // Also update the voiceService commandModes map for this socket
    if (voiceService && voiceService.commandModes) {
      voiceService.commandModes.set(socket.id, active);
    }
  });

  socket.on('disconnect', () => {
    if (connectedWaiters.has(socket.id)) {
      const waiter = connectedWaiters.get(socket.id);
      console.log(`Waiter disconnected: ${waiter.name}`);
      connectedWaiters.delete(socket.id);
      broadcastWaiterStatus();
    }
    console.log('Client disconnected:', socket.id);
  });

  // Send current status to newly connected client (e.g. admin opening dashboard)
  socket.emit('waiterStatusUpdate', Array.from(connectedWaiters.values()));
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'VoicePOS Backend Running' });
});

// Staff Login (Admin & Manager)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await Admin.findOne({ username });
    
    if (!user || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET);
    res.json({ token, role: user.role, user: { id: user._id, username: user.username, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Menu Routes — waiter gets all items (unavailable shown as greyed out)
app.get('/api/menu', async (req, res) => {
  try {
    const menu = await Menu.find().sort({ category: 1, name: 1 });
    res.json(menu);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin menu — all items including unavailable
app.get('/api/menu/all', async (req, res) => {
  try {
    const menu = await Menu.find().sort({ category: 1, name: 1 });
    res.json(menu);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add new menu item
app.post('/api/menu', async (req, res) => {
  try {
    const menuItem = new Menu(req.body);
    await menuItem.save();
    res.status(201).json(menuItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update menu item
app.put('/api/menu/:id', async (req, res) => {
  try {
    const menuItem = await Menu.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true, runValidators: true }
    );
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }
    res.json(menuItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete menu item
app.delete('/api/menu/:id', async (req, res) => {
  try {
    const menuItem = await Menu.findByIdAndDelete(req.params.id);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Table Routes
app.get('/api/tables', async (req, res) => {
  try {
    const tables = await Table.find().sort({ tableNumber: 1 });
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update customer name for table
app.put('/api/tables/:id/customer', async (req, res) => {
  try {
    const { customerName, mobileNumber } = req.body;
    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { customerName, mobileNumber },
      { new: true }
    );
    
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    
    // Broadcast table update
    io.emit('tableUpdated', table);
    
    res.json({ success: true, table });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reset table
app.put('/api/tables/:id/reset', async (req, res) => {
  try {
    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { status: 'idle', items: [], total: 0, customerName: '', mobileNumber: '', startTime: null, mergeGroupId: null },
      { new: true }
    );
    if (!table) return res.status(404).json({ message: 'Table not found' });
    io.emit('tableUpdated', table);
    res.json({ success: true, table });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Merge tables
app.post('/api/tables/merge', async (req, res) => {
  try {
    const { tableIds } = req.body; // array of Table _id strings
    if (!tableIds || tableIds.length < 2) {
      return res.status(400).json({ message: 'At least 2 tables required to merge' });
    }

    const tables = await Table.find({ _id: { $in: tableIds } });
    if (tables.length !== tableIds.length) {
      return res.status(404).json({ message: 'One or more tables not found' });
    }

    // Only idle tables can be merged
    const nonIdle = tables.filter(t => t.status !== 'idle');
    if (nonIdle.length > 0) {
      return res.status(400).json({
        message: `Tables ${nonIdle.map(t => t.tableNumber).join(', ')} must be idle before merging`
      });
    }

    // Use existing group if any table already has one, else create new
    const existingGroup = tables.find(t => t.mergeGroupId)?.mergeGroupId;
    const groupId = existingGroup || `group_${Date.now()}`;

    await Table.updateMany({ _id: { $in: tableIds } }, { mergeGroupId: groupId });

    const updatedTables = await Table.find({ _id: { $in: tableIds } });
    updatedTables.forEach(t => io.emit('tableUpdated', t));

    res.json({ success: true, groupId, tables: updatedTables });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Unmerge tables
app.post('/api/tables/unmerge', async (req, res) => {
  try {
    const { groupId } = req.body;
    if (!groupId) return res.status(400).json({ message: 'groupId required' });

    const tables = await Table.find({ mergeGroupId: groupId });
    await Table.updateMany({ mergeGroupId: groupId }, { mergeGroupId: null });

    const updatedTables = await Table.find({ _id: { $in: tables.map(t => t._id) } });
    updatedTables.forEach(t => io.emit('tableUpdated', t));

    res.json({ success: true, tables: updatedTables });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manual generate bill
app.post('/api/tables/:id/generate-bill', async (req, res) => {
  try {
    const { paymentMode = 'cash' } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found' });

    // Collect all tables in merge group or just this one
    let allTables = [table];
    if (table.mergeGroupId) {
      allTables = await Table.find({ mergeGroupId: table.mergeGroupId });
    }

    const hasItems = allTables.some(t => t.items.length > 0);
    if (!hasItems) return res.status(400).json({ message: 'No items on table' });

    // Merge items
    const mergedMap = {};
    for (const t of allTables) {
      for (const item of t.items) {
        if (mergedMap[item.name]) mergedMap[item.name].quantity += item.quantity;
        else mergedMap[item.name] = { name: item.name, price: item.price, quantity: item.quantity };
      }
    }
    const mergedItems = Object.values(mergedMap);
    const subtotal = mergedItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    const primaryTable = allTables.find(t => t.customerName) || table;
    const earliestStart = allTables.reduce((min, t) => t.startTime && (!min || t.startTime < min) ? t.startTime : min, null) || new Date();
    const endTime = new Date();
    const duration = Math.round((endTime - earliestStart) / 60000);
    const tableNumbers = allTables.map(t => t.tableNumber).sort((a, b) => a - b);

    const now = new Date();
    const dateStr = now.getFullYear().toString().slice(-2) + (now.getMonth()+1).toString().padStart(2,'0') + now.getDate().toString().padStart(2,'0');
    const customerCode = primaryTable.customerName ? primaryTable.customerName.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3) : 'UNK';
    const billNumber = `BILL-${dateStr}-${customerCode}-${tableNumbers.join('+')}`;

    const bill = new Bill({
      billNumber,
      tableNumber: tableNumbers[0],
      tableNumbers,
      customerName: primaryTable.customerName,
      mobileNumber: primaryTable.mobileNumber || '',
      items: mergedItems,
      subtotal, tax, total,
      startTime: earliestStart,
      endTime, duration,
      paymentMode,
      generatedBy: 'manual'
    });

    await bill.save();

    for (const t of allTables) {
      t.status = 'completed';
      t.mergeGroupId = null;
      await t.save();
      io.emit('tableUpdated', t);
    }
    io.emit('billGenerated', bill);

    res.json({ success: true, bill });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manual clear table
app.post('/api/tables/:id/clear', async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ message: 'Table not found' });

    let allTables = [table];
    if (table.mergeGroupId) {
      allTables = await Table.find({ mergeGroupId: table.mergeGroupId });
    }

    for (const t of allTables) {
      t.items = []; t.total = 0; t.customerName = ''; t.mobileNumber = '';
      t.status = 'idle'; t.startTime = null; t.mergeGroupId = null;
      await t.save();
      io.emit('tableUpdated', t);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Category Routes
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Category name is required' });
    const existing = await Category.findOne({ name: name.trim() });
    if (existing) return res.status(400).json({ message: 'Category already exists' });
    const category = new Category({ name: name.trim() });
    await category.save();
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/categories/:id', async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Waiter Routes
app.get('/api/waiters', async (req, res) => {
  try {
    const waiters = await Waiter.find().sort({ createdAt: -1 });
    res.json(waiters);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/waiters', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Name is required' });
    const waiter = new Waiter({ name: name.trim() });
    await waiter.save();
    res.status(201).json(waiter);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/waiters/:id/regenerate', async (req, res) => {
  try {
    const { v4: uuidv4 } = require('uuid');
    const waiter = await Waiter.findByIdAndUpdate(
      req.params.id,
      { token: uuidv4() },
      { new: true }
    );
    if (!waiter) return res.status(404).json({ message: 'Waiter not found' });
    res.json(waiter);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/waiters/:id', async (req, res) => {
  try {
    const waiter = await Waiter.findByIdAndDelete(req.params.id);
    if (!waiter) return res.status(404).json({ message: 'Waiter not found' });
    res.json({ message: 'Waiter deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Validate waiter token (called when waiter scans QR)
app.get('/api/waiters/validate/:token', async (req, res) => {
  try {
    const waiter = await Waiter.findOne({ token: req.params.token, active: true });
    if (!waiter) return res.status(401).json({ valid: false, message: 'Invalid or revoked QR code' });
    res.json({ valid: true, waiter: { _id: waiter._id, name: waiter.name } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Staff Routes (admin only)
app.get('/api/staff', async (req, res) => {
  try {
    const staff = await Admin.find({}, { password: 0 }).sort({ createdAt: -1 });
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const { username, password, role } = req.body;
    if (!username?.trim() || !password || !role) {
      return res.status(400).json({ message: 'Username, password and role are required' });
    }
    const existing = await Admin.findOne({ username: username.trim() });
    if (existing) return res.status(400).json({ message: 'Username already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const member = new Admin({ username: username.trim(), password: hashed, role });
    await member.save();
    res.status(201).json({ _id: member._id, username: member.username, role: member.role, createdAt: member.createdAt });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/staff/:id', async (req, res) => {
  try {
    const member = await Admin.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ message: 'Staff member not found' });
    res.json({ message: 'Staff member deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Bills Routes
app.get('/api/bills', async (req, res) => {
  try {
    const { date } = req.query;
    let query = {};
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query = { createdAt: { $gte: startDate, $lt: endDate } };
    }
    const bills = await Bill.find(query).sort({ createdAt: -1 });
    res.json(bills);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Analytics Routes
app.get('/api/analytics/dashboard', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayRevenue = await Bill.aggregate([
      { $match: { createdAt: { $gte: today } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const weeklyRevenue = await Bill.aggregate([
      { $match: { createdAt: { $gte: weekAgo } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    
    const totalRevenue = await Bill.aggregate([
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    
    const totalBills = await Bill.countDocuments();
    
    const avgBillValue = await Bill.aggregate([
      { $group: { _id: null, avg: { $avg: '$total' } } }
    ]);
    
    // Top 10 items
    const topItems = await Bill.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.name', total: { $sum: '$items.quantity' } } },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);
    
    // Revenue for last 7 days
    const revenue7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const dayRevenue = await Bill.aggregate([
        { $match: { createdAt: { $gte: date, $lt: nextDate } } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ]);
      
      revenue7Days.push({
        date: date.toISOString().split('T')[0],
        revenue: dayRevenue[0]?.total || 0
      });
    }
    
    const menuCount = await Menu.countDocuments();
    const tableCount = await Table.countDocuments();

    res.json({
      todayRevenue: todayRevenue[0]?.total || 0,
      weeklyRevenue: weeklyRevenue[0]?.total || 0,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalBills,
      avgBillValue: avgBillValue[0]?.avg || 0,
      topItems,
      revenue7Days,
      menuCount,
      tableCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
