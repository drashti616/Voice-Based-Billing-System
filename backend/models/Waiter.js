const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const WaiterSchema = new mongoose.Schema({
  name:   { type: String, required: true, trim: true },
  token:  { type: String, unique: true, default: () => uuidv4() },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Waiter', WaiterSchema);
