const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: {
    type: Number,
    required: true,
    unique: true
  },
  capacity: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['idle', 'active', 'completed'],
    default: 'idle'
  },
  items: [{
    name: String,
    price: Number,
    quantity: Number
  }],
  total: {
    type: Number,
    default: 0
  },
  customerName: {
    type: String,
    default: ''
  },
  mobileNumber: {
    type: String,
    default: ''
  },
  startTime: {
    type: Date,
    default: null
  },
  mergeGroupId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Instance method to recalculate total
tableSchema.methods.recalcTotal = function() {
  this.total = this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  return this.total;
};

// Instance method to reset table
tableSchema.methods.reset = function() {
  this.items = [];
  this.total = 0;
  this.customerName = '';
  this.mobileNumber = '';
  this.status = 'idle';
  this.startTime = null;
  this.mergeGroupId = null;
  return this.save();
};

module.exports = mongoose.model('Table', tableSchema);
