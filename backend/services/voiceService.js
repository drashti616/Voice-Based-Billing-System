const WebSocket = require('ws');
const url = require('url');
const Menu = require('../models/Menu');
const Table = require('../models/Table');
const Bill = require('../models/Bill');

const generateBillNumber = (customerName, tableNumber) => {
  const now = new Date();
  const dateStr = now.getFullYear().toString().slice(-2) +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0');
  const customerCode = customerName
    ? customerName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
    : 'UNK';
  return `BILL-${dateStr}-${customerCode}-${tableNumber}`;
};

// Hindi (Hinglish) numbers
const hindiNumbers = {
  'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'paanch': 5,
  'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10
};

// Gujarati numbers (romanized)
const gujaratiNumbers = {
  'ek': 1, 'be': 2, 'tran': 3, 'char': 4, 'paanch': 5,
  'chha': 6, 'saat': 7, 'aath': 8, 'nav': 9, 'das': 10
};

// Gujarati script numbers
const gujaratiScriptNumbers = {
  '૧': 1, '૨': 2, '૩': 3, '૪': 4, '૫': 5,
  '૬': 6, '૭': 7, '૮': 8, '૯': 9, '૧૦': 10
};

// Hindi script numbers
const hindiScriptNumbers = {
  '१': 1, '२': 2, '३': 3, '४': 4, '५': 5,
  '६': 6, '७': 7, '८': 8, '९': 9, '१०': 10
};

const commandHistory = new Map();
const waiterContexts = new Map(); // waiterId -> { lastTableNumber }

class VoiceService {
  constructor(io, server) {
    this.io = io;
    // Per-socket command mode: socketId -> boolean
    this.commandModes = new Map();
    this.setupWebSocketServer(server);
  }

  setupWebSocketServer(server) {
    this.wss = new WebSocket.Server({
      server,
      path: '/voice-stream',
      perMessageDeflate: false
    });

    this.wss.on('connection', (ws, req) => {
      const urlParams = url.parse(req.url, true).query;
      const waiterId = urlParams.waiterId || 'unknown';
      ws.waiterId = waiterId;
      console.log(`Voice WebSocket connected for waiter: ${waiterId}`);
      
      const socketId = Date.now().toString();
      this.commandModes.set(socketId, false);
      console.log('Voice WebSocket connected:', socketId);

      const deepgramUrl = `wss://api.deepgram.com/v1/listen?model=nova-2&language=multi&smart_format=true&interim_results=true&endpointing=300&utterance_end_ms=1000&keepalive=true`;
      const deepgramConnection = new WebSocket(deepgramUrl, {
        headers: {
          Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`
        }
      });
      const audioBuffer = [];
      let isDeepgramReady = false;

      deepgramConnection.on('open', () => {
        console.log('Deepgram connection opened successfully');
        isDeepgramReady = true;
        // Flush any buffered chunks (especially the WebM/MP4 header!)
        while (audioBuffer.length > 0) {
          deepgramConnection.send(audioBuffer.shift());
        }
      });

      deepgramConnection.on('close', (code, reason) => {
        console.log(`Deepgram connection closed: code=${code}, reason=${reason}`);
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      });

      deepgramConnection.on('error', (err) => {
        console.error('Deepgram err:', err.message || err);
      });

      deepgramConnection.on('unexpected-response', (request, response) => {
        console.error(`Deepgram rejected connection: ${response.statusCode} ${response.statusMessage}`);
        console.error('Check if your DEEPGRAM_API_KEY in .env is correct and has not expired.');
      });

      deepgramConnection.on('message', (message) => {
        let data;
        try {
          data = JSON.parse(message);
        } catch (e) {
          console.error('[Deepgram] Invalid JSON:', message);
          return;
        }

        if (data.error || data.err_code || data.err_msg) {
          console.error('[Deepgram] API Error:', data);
          return;
        }

        const transcript = data.channel?.alternatives?.[0]?.transcript;
        const isFinal = data.is_final;

        if (transcript) {
          console.log(`[Transcript] isFinal=${isFinal}: "${transcript}"`);
          this.io.emit('transcript', { text: transcript, isFinal });

          if (isFinal) {
            const normalized = this.normalizeText(transcript);

            if (this.isStartCommand(normalized)) {
              this.io.emit('commandModeChanged', { active: true });
              this.io.emit('voiceResult', {
                transcript,
                intent: { action: 'start_mic' },
                result: { success: true, message: '🎤 Mic activated' }
              });
            } else if (this.isStopCommand(normalized)) {
              this.io.emit('commandModeChanged', { active: false });
              this.io.emit('voiceResult', {
                transcript,
                intent: { action: 'stop_mic' },
                result: { success: true, message: '🔇 Mic deactivated' }
              });
            } else {
              this.processVoiceCommand(transcript, ws.waiterId);
            }
          }
        }
      });

      ws.on('message', (data) => {
        console.log(`[Audio] Received chunk size: ${data.length} bytes`);
        if (isDeepgramReady) {
          deepgramConnection.send(data);
        } else {
          // Store the audio header and initial chunks until connection is established
          audioBuffer.push(data);
        }
      });

      const keepAliveInterval = setInterval(() => {
        if (deepgramConnection.readyState === WebSocket.OPEN) {
          deepgramConnection.send(JSON.stringify({ type: 'KeepAlive' }));
        }
      }, 5000);

      ws.on('close', () => {
        clearInterval(keepAliveInterval);
        this.commandModes.delete(socketId);
        console.log('Voice WebSocket disconnected:', socketId);
        if (deepgramConnection.readyState === WebSocket.OPEN) {
          deepgramConnection.close();
        }
      });
    });
  }

  isStartCommand(text) {
    // English + Hindi romanized + Gujarati romanized
    return /start\s*mic|start\s*listening|mic\s*on|shuru|sun\b|start\s*order|sharu\s*karo|sambhalo|mic\s*chalu|taiyar/.test(text);
  }

  isStopCommand(text) {
    // English + Hindi romanized + Gujarati romanized
    return /stop\s*mic|stop\s*listening|mic\s*off|band\s*kar|ruk\b|stop\s*order|band\s*karo|roko|mic\s*band|bas\s*karo|thambh/.test(text);
  }

  normalizeText(text) {
    let result = text.toLowerCase().trim();

    // Replace Hindi script numbers (unicode)
    const hindiScript = [['१', '1'], ['२', '2'], ['३', '3'], ['४', '4'], ['५', '5'], ['६', '6'], ['७', '7'], ['८', '8'], ['९', '9']];
    hindiScript.forEach(([s, d]) => { result = result.split(s).join(d); });

    // Replace Gujarati script numbers (unicode)
    const gujScript = [['૧', '1'], ['૨', '2'], ['૩', '3'], ['૪', '4'], ['૫', '5'], ['૬', '6'], ['૭', '7'], ['૮', '8'], ['૯', '9']];
    gujScript.forEach(([s, d]) => { result = result.split(s).join(d); });

    // Replace romanized numbers (Hindi + Gujarati + English)
    const englishNumbers = {
      'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
      'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10
    };
    const allNumbers = { ...hindiNumbers, ...gujaratiNumbers, ...englishNumbers };
    Object.entries(allNumbers).forEach(([word, digit]) => {
      result = result.replace(new RegExp(`\\b${word}\\b`, 'g'), String(digit));
    });

    // Gujarati/Hindi keywords → English equivalents
    result = result
      // table variants
      .replace(/\btebel\b|\btabel\b/g, 'table')
      // go to table
      .replace(/\bjao\s*table\b|\bja\s*table\b|\bjaao\s*table\b|\bjaav\s*table\b|\bjaavo\s*table\b/g, 'go to table')
      // merge / join
      .replace(/\bbhega\s*karo\b|\bbhega\b|\bmerge\s*karo\b|\bjod\b|\bjodo\b|\bjoḍo\b/g, 'merge')
      .replace(/\bsathe\b/g, 'with')
      // customer name
      .replace(/\bgrahak\s*naam\b|\bgrahak\s*name\b|\bgraahak\s*naam\b|\bgrahak\b/g, 'customer name')
      .replace(/\bnaam\s*chhe\b|\bnaam\s*hai\b/g, 'customer name')
      // mobile number
      .replace(/\bfon\s*number\b|\bmobile\s*no\b|\bnumber\s*chhe\b/g, 'mobile number')
      // generate bill
      .replace(/\bbill\s*banao\b|\bbill\s*karo\b|\bbill\s*kadho\b|\bbill\s*kaado\b/g, 'generate bill')
      // print bill
      .replace(/\bprint\s*karo\b|\bprint\s*karvo\b|\bchhaapo\b|\bchapo\b/g, 'print bill')
      // clear table
      .replace(/\bsaaf\s*karo\b|\bkhali\s*karo\b|\bkhali\b/g, 'clear table')
      // remove
      .replace(/\bhatao\b|\bkam\s*karo\b|\bkadho\b|\bkaado\b/g, 'remove')
      // add
      .replace(/\badd\s*karo\b|\blaao\b|\blaavo\b/g, 'add');

    return result;
  }

  parseIntent(text) {
    const normalized = this.normalizeText(text);

    // Extract table numbers (supports "table4", "table 4", "table no 4", "table - 4")
    const allTableMatches = [...normalized.matchAll(/table(?:[\s\-]*number|[\s\-]*no\.?|[\s\-]*num)?[\s\-]*(\d+)/gi)];
    const tableNumber = allTableMatches[0] ? parseInt(allTableMatches[0][1]) : null;
    const secondTableNumber = allTableMatches[1] ? parseInt(allTableMatches[1][1]) : null;

    let action = 'unknown';

    // Order matters — check specific updates first
    if (/customer\s*name|name\s*is|name\s*as|naam\s*hai|naam\s*chhe|naam/.test(normalized)) {
      action = 'set_customer';
    } else if (/mobile\s*number|phone\s*number|number\s*hai|number\s*as/.test(normalized)) {
      action = 'set_mobile';
    } else if (/go\s*to\s*table|select\s*table|open\s*table/.test(normalized)) {
      action = 'go_to_table';
    } else if (/merge\s*table/.test(normalized)) {
      action = 'merge_tables';
    } else if (/unmerge|split\s*table/.test(normalized)) {
      action = 'unmerge_tables';
    } else if (/print\s*bill|print/.test(normalized)) {
      action = 'print_bill';
    } else if (/generate\s*bill|bill\s*banao|bill\s*do/.test(normalized)) {
      action = 'generate_bill';
    } else if (/clear\s*table|reset\s*table|saaf/.test(normalized)) {
      action = 'clear_table';
    } else if (/remove|hatao|kam\s*karo/.test(normalized)) {
      action = 'remove';
    } else if (tableNumber) {
      action = 'add_items';
    }

    // Extract items with quantities
    const items = [];
    const quantityPattern = /(\d+)\s+([a-z][a-z\s]{1,30}?)(?=\s+table|\s+\d|,|$)/gi;
    let match;
    while ((match = quantityPattern.exec(normalized)) !== null) {
      const qty = parseInt(match[1]);
      const name = match[2].trim().replace(/\s+/g, ' ');
      if (name && name !== 'table' && qty > 0 && qty < 100) {
        items.push({ name, quantity: qty });
      }
    }

    // Extract customer name - more flexible (including "as", "for", etc.)
    let customerName = '';
    const nameMatch = normalized.match(/(?:customer\s*name|name\s*is|name\s*as|naam\s*hai|naam\s*chhe)\s+([a-z0-9]+(?:\s+[a-z0-9]+)*?)(?:\s+for\s+table|\s+table|\s+mobile|$)/i)
      || normalized.match(/(?:naam|name)(?:\s+as)?\s+([a-z0-9]+(?:\s+[a-z0-9]+)*?)(?:\s+table|$)/i);
    if (nameMatch) customerName = nameMatch[1].trim();

    // Extract mobile number - more flexible (including "as")
    let mobileNumber = '';
    const mobileMatch = normalized.match(/(?:mobile|phone|number)(?:\s+as)?\s*(?:is|number|no\.?)?\s*(\+?[\d\s]{5,15})/i);
    if (mobileMatch) mobileNumber = mobileMatch[1].replace(/\s/g, '').trim();

    return { action, tableNumber, secondTableNumber, items, customerName, mobileNumber, originalText: text };
  }

  async findMenuItem(itemName) {
    const menuItems = await Menu.find({ available: true });
    const clean = itemName.toLowerCase().trim();

    // Exact name match
    let item = menuItems.find(mi => mi.name.toLowerCase() === clean);
    // Alias match
    if (!item) item = menuItems.find(mi => mi.aliases?.some(a => a.toLowerCase() === clean));
    // Partial match
    if (!item) item = menuItems.find(mi =>
      mi.name.toLowerCase().includes(clean) || clean.includes(mi.name.toLowerCase())
    );
    // Word overlap match
    if (!item) {
      const words = clean.split(' ').filter(w => w.length > 2);
      item = menuItems.find(mi =>
        words.some(w => mi.name.toLowerCase().includes(w) ||
          mi.aliases?.some(a => a.toLowerCase().includes(w)))
      );
    }
    return item;
  }

  async executeIntent(intent, waiterId) {
    try {
      let { action, tableNumber, secondTableNumber, items, customerName, mobileNumber } = intent;

      // --- Context Recovery ---
      if (!tableNumber && waiterId && waiterContexts.has(waiterId)) {
        tableNumber = waiterContexts.get(waiterId).lastTableNumber;
        console.log(`[Context] Recovered table ${tableNumber} for waiter ${waiterId}`);
        // Inject back into intent so return result is accurate
        intent.tableNumber = tableNumber;
      }

      // --- Context Storage ---
      if (tableNumber && waiterId) {
        waiterContexts.set(waiterId, { lastTableNumber: tableNumber });
      }

      const commandKey = JSON.stringify({ action, tableNumber, items, customerName, mobileNumber });
      const now = Date.now();
      if (commandHistory.has(commandKey) && (now - commandHistory.get(commandKey)) < 3000) {
        return { success: false, message: 'Duplicate command ignored' };
      }
      commandHistory.set(commandKey, now);

      switch (action) {
        case 'go_to_table': return { success: true, message: `Navigating to table ${tableNumber}`, tableNumber, action: 'go_to_table' };
        case 'merge_tables': return await this.mergeTables(tableNumber, secondTableNumber);
        case 'unmerge_tables': return await this.unmergeTables(tableNumber);
        case 'add_items':
          if (!items || items.length === 0) {
            // Fallback: If no food items were heard, assume they just want to navigate to the table!
            return { success: true, message: `Navigating to table ${tableNumber}`, tableNumber, action: 'go_to_table' };
          }
          return await this.addItemsToTable(tableNumber, items);
        case 'remove': return await this.removeItemFromTable(tableNumber, items[0]);
        case 'generate_bill': return await this.generateBill(tableNumber);
        case 'print_bill': return { success: true, message: `Printing bill for table ${tableNumber}`, tableNumber, action: 'print_bill' };
        case 'clear_table': return await this.clearTable(tableNumber);
        case 'set_customer': return await this.setCustomerName(tableNumber, customerName);
        case 'set_mobile': return await this.setMobileNumber(tableNumber, mobileNumber);
        default: return { success: false, message: 'Command not recognized' };
      }
    } catch (error) {
      console.error('Voice command execution error:', error);
      return { success: false, message: error.message };
    }
  }

  async mergeTables(tableNumber, secondTableNumber) {
    if (!tableNumber || !secondTableNumber) {
      return { success: false, message: 'Two table numbers required to merge' };
    }
    const tables = await Table.find({ tableNumber: { $in: [tableNumber, secondTableNumber] } });
    if (tables.length !== 2) return { success: false, message: 'One or more tables not found' };

    const nonIdle = tables.filter(t => t.status !== 'idle');
    if (nonIdle.length > 0) {
      return { success: false, message: `Tables ${nonIdle.map(t => t.tableNumber).join(', ')} must be idle to merge` };
    }

    const groupId = `group_${Date.now()}`;
    const ids = tables.map(t => t._id);
    await Table.updateMany({ _id: { $in: ids } }, { mergeGroupId: groupId });
    const updated = await Table.find({ _id: { $in: ids } });
    updated.forEach(t => this.io.emit('tableUpdated', t));

    return { success: true, message: `Table ${tableNumber} and table ${secondTableNumber} merged` };
  }

  async unmergeTables(tableNumber) {
    const table = await Table.findOne({ tableNumber });
    if (!table?.mergeGroupId) return { success: false, message: 'Table is not merged' };
    const tables = await Table.find({ mergeGroupId: table.mergeGroupId });
    await Table.updateMany({ mergeGroupId: table.mergeGroupId }, { mergeGroupId: null });
    const updated = await Table.find({ _id: { $in: tables.map(t => t._id) } });
    updated.forEach(t => this.io.emit('tableUpdated', t));
    return { success: true, message: `Tables unmerged` };
  }

  async addItemsToTable(tableNumber, items) {
    if (!tableNumber) return { success: false, message: 'Table number required' };
    if (!items || items.length === 0) return { success: false, message: 'No items detected' };

    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };

    if (table.status === 'idle') { table.status = 'active'; table.startTime = new Date(); }

    for (const item of items) {
      const menuItem = await this.findMenuItem(item.name);
      if (!menuItem) return { success: false, message: `Item "${item.name}" not found in menu` };
      const existing = table.items.find(i => i.name === menuItem.name);
      if (existing) existing.quantity += item.quantity;
      else table.items.push({ name: menuItem.name, price: menuItem.price, quantity: item.quantity });
    }

    table.recalcTotal();
    await table.save();
    this.io.emit('tableUpdated', table);
    return { success: true, message: `Added ${items.map(i => `${i.quantity} ${i.name}`).join(', ')} to table ${tableNumber}` };
  }

  async removeItemFromTable(tableNumber, item) {
    if (!tableNumber || !item) return { success: false, message: 'Table number and item required' };
    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };
    const menuItem = await this.findMenuItem(item.name);
    if (!menuItem) return { success: false, message: `Item "${item.name}" not found` };
    const existing = table.items.find(i => i.name === menuItem.name);
    if (!existing) return { success: false, message: `Item not on table` };
    existing.quantity -= item.quantity;
    if (existing.quantity <= 0) table.items = table.items.filter(i => i.name !== menuItem.name);
    table.recalcTotal();
    await table.save();
    this.io.emit('tableUpdated', table);
    return { success: true, message: `Removed ${item.quantity} ${item.name} from table ${tableNumber}` };
  }

  async generateBill(tableNumber, paymentMode = 'cash') {
    if (!tableNumber) return { success: false, message: 'Table number required' };
    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };

    let allTables = [table];
    if (table.mergeGroupId) allTables = await Table.find({ mergeGroupId: table.mergeGroupId });

    if (!allTables.some(t => t.items.length > 0)) return { success: false, message: 'No items on table' };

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
    const tableNumbers = allTables.map(t => t.tableNumber).sort((a, b) => a - b);

    const bill = new Bill({
      billNumber: generateBillNumber(primaryTable.customerName, tableNumbers.join('+')),
      tableNumber: tableNumbers[0], tableNumbers,
      customerName: primaryTable.customerName,
      mobileNumber: primaryTable.mobileNumber || '',
      items: mergedItems, subtotal, tax, total,
      startTime: earliestStart, endTime: new Date(),
      duration: Math.round((new Date() - earliestStart) / 60000),
      paymentMode, generatedBy: 'voice'
    });
    await bill.save();

    for (const t of allTables) {
      t.status = 'completed'; t.mergeGroupId = null;
      await t.save();
      this.io.emit('tableUpdated', t);
    }
    this.io.emit('billGenerated', bill);
    return { success: true, message: `Bill generated for table ${tableNumbers.join(' & ')}`, bill };
  }

  async clearTable(tableNumber) {
    if (!tableNumber) return { success: false, message: 'Table number required' };
    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };
    await table.reset();
    this.io.emit('tableUpdated', table);
    return { success: true, message: `Table ${tableNumber} cleared` };
  }

  async setCustomerName(tableNumber, customerName) {
    if (!tableNumber) return { success: false, message: 'Table number required' };
    if (!customerName) return { success: false, message: 'Customer name required' };
    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };
    table.customerName = customerName;
    await table.save();
    this.io.emit('tableUpdated', table);
    return { success: true, message: `Customer name set to "${customerName}" for table ${tableNumber}` };
  }

  async setMobileNumber(tableNumber, mobileNumber) {
    if (!tableNumber) return { success: false, message: 'Table number required' };
    if (!mobileNumber) return { success: false, message: 'Mobile number required' };
    const table = await Table.findOne({ tableNumber });
    if (!table) return { success: false, message: `Table ${tableNumber} not found` };
    table.mobileNumber = mobileNumber;
    await table.save();
    this.io.emit('tableUpdated', table);
    return { success: true, message: `Mobile number set to ${mobileNumber} for table ${tableNumber}` };
  }

  async processVoiceCommand(transcript, waiterId) {
    console.log(`[DEBUG] Processing Voice Command (Waiter: ${waiterId}) for: "${transcript}"`);
    const intent = this.parseIntent(transcript);
    console.log(`[DEBUG] Parsed Intent:`, intent);
    const result = await this.executeIntent(intent, waiterId);
    console.log(`[DEBUG] Execution Result:`, result);
    this.io.emit('voiceResult', { transcript, intent, result });
  }
}

module.exports = VoiceService;
