const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
  billNumber: {
    type: String,
    required: true,
    unique: true
  },
  tableNumber: {
    type: Number,
    required: true
  },
  tableNumbers: {
    type: [Number],
    default: []
  },
  customerName: {
    type: String,
    default: ''
  },
  mobileNumber: {
    type: String,
    default: ''
  },
  items: [{
    name: String,
    price: Number,
    quantity: Number
  }],
  subtotal: {
    type: Number,
    required: true
  },
  tax: {
    type: Number,
    required: true
  },
  taxPercent: {
    type: Number,
    default: 5
  },
  total: {
    type: Number,
    required: true
  },
  paymentMode: {
    type: String,
    enum: ['cash', 'card', 'upi'],
    default: 'cash'
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    default: Date.now
  },
  duration: {
    type: Number, // in minutes
    required: true
  },
  generatedBy: {
    type: String,
    enum: ['voice', 'manual'],
    default: 'voice'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Bill', billSchema);
