# VoicePOS — AI Voice-Powered Indian Restaurant Billing System

> [!IMPORTANT]
> **Project Status: Work in Progress (WIP)** 🏗️
> This project is currently under active development. While the core voice-processing engine and billing logic are functional, some advanced analytics and edge-case handling are still being refined.

## 🚀 Features

### Waiter Interface
- **Voice-Powered Ordering**: Always-on voice listening with real-time transcription
- **Live Waveform Visualization**: Animated audio waveform using Web Audio API
- **Table Management**: 10-table grid with color-coded status (idle/active/completed)
- **Menu Display**: 40+ Indian restaurant items with Unsplash images
- **Bill Generation**: Automatic bill calculation with 5% GST
- **Real-time Updates**: Live table status updates via Socket.io

### Admin Dashboard (Standard GUI)
- **Analytics Dashboard**: Revenue charts, top items, and performance metrics
- **Menu Management**: Add/edit/delete menu items and manage voice aliases
- **Bill History**: Complete transaction history with filtering
- **Table Management**: Live table status and manual reset capabilities
- **JWT Authentication**: Secure admin login system

### Voice Commands
- `"ek butter chicken table 3"` → Add items in Hindi/English
- `"two naan and one lassi table 5"` → Fully English command
- `"remove 1 coke table 4"` → Decrement item quantity by voice
- `"generate bill table 4"` / `"bill banao"` → Lock table and calculate tax
- `"clear table 6"` / `"saaf karo"` → Reset table to idle state
- `"merge table 1 with table 2"` → Connect physical tables in the UI
- `"customer name Rahul table 3"` → Sync customer details for the final receipt

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite** for fast development
- **TailwindCSS** for styling with custom orange theme
- **Zustand** for state management
- **Socket.io-client** for real-time updates
- **Recharts** for analytics charts
- **Axios** for API calls
- **React Hot Toast** for notifications

### Backend
- **Node.js** + **Express** server
- **MongoDB** with **Mongoose** ODM
- **Socket.io** for real-time communication
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Deepgram Nova-2** for speech-to-text

### Voice Architecture
- **Deepgram WebSocket**: Real-time streaming with **Trilingual** support (Hindi, English, and Gujarati).
- **Voice Processing Pipeline**: Normalizer → Intent Parser → Context Manager → Executor.
- **Context Recovery**: Remembers the "active table" so you don't have to repeat the table number for every item.
- **Deduplication**: 3-second command window to prevent accidental double-orders.
- **Number Support**:
  - **English**: one, two, three...
  - **Hindi**: ek, do, teen... (including १, २, ३ script)
  - **Gujarati**: ek, be, tran... (including ૧, ૨, ૩ script)

## 📋 Menu Items (40+)

### Categories
- **Starters**: Veg Seekh Kebab, Paneer Tikka, Chicken Tikka, Tandoori Chicken, Samosa, Aloo Tikki, Fish Amritsari
- **Main Course — Veg**: Dal Makhani, Paneer Butter Masala, Palak Paneer, Shahi Paneer, Chana Masala, Aloo Gobi, Mix Veg
- **Main Course — Non-Veg**: Butter Chicken, Chicken Curry, Mutton Rogan Josh, Mutton Keema, Prawn Masala, Fish Curry
- **Breads**: Butter Naan, Garlic Naan, Tandoori Roti, Paratha, Puri
- **Rice & Biryani**: Veg Biryani, Chicken Biryani, Mutton Biryani, Jeera Rice, Veg Pulao
- **Snacks & Fast Food**: Veg Burger, Chicken Burger, French Fries, Veg Sandwich, Pav Bhaji
- **Desserts**: Gulab Jamun, Rasmalai, Gajar Halwa, Kulfi, Ice Cream
- **Beverages**: Masala Chai, Cold Coffee, Mango Lassi, Sweet Lassi, Fresh Lime Soda, Coke/Pepsi, Mineral Water, Fresh Juice

## 🏗️ Project Structure

```
VoicePOS/
├── backend/
│   ├── models/           # MongoDB schemas
│   ├── services/         # Voice service & business logic
│   ├── server.js         # Main server file
│   ├── seed.js           # Database seeding
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── stores/       # Zustand stores
│   │   ├── services/     # API & socket services
│   │   └── hooks/        # Custom hooks
│   ├── public/
│   └── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB 5.0+
- Deepgram API Key

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd VoicePOS
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

### Configuration

4. **Set up environment variables**
Create `.env` file in `backend/`:
```env
MONGODB_URI=mongodb://localhost:27017/restaurant_billing
JWT_SECRET=voicepos_secret_key
PORT=5000
DEEPGRAM_API_KEY=your_deepgram_api_key_here
```

### Database Setup

5. **Seed the database**
```bash
cd backend
npm run seed
```

This will:
- Create 40+ menu items with voice aliases
- Create 2 admin accounts
- Set up 10 tables (4 tables for 2 guests, 4 for 4 guests, 2 for 6 guests)

### Running the Application

6. **Start the backend server**
```bash
cd backend
npm start
```
Server runs on `http://localhost:5000`

7. **Start the frontend development server**
```bash
cd frontend
npm run dev
```
Frontend runs on `http://localhost:5173`

## 🔐 Admin Login

Use these credentials to access the admin dashboard:

**Primary Admin:**
- Username: `admin`
- Password: `admin123`

**Secondary Admin:**
- Username: `billing_hackathon`
- Password: `hackathon.20326`

## 🎯 Usage

### For Waiters
1. Navigate to `http://localhost:5173/waiter`
2. The voice system starts automatically - no buttons needed
3. Speak natural commands like "ek butter chicken table 3"
4. View real-time transcripts and table updates
5. Generate bills with voice commands

### For Admins
1. Navigate to `http://localhost:5173/admin/login`
2. Login with admin credentials
3. View analytics dashboard
4. Manage menu items
5. View bill history and table status

## 🎨 Design Features

- **Light Theme**: Clean, modern interface with orange (#F97316) primary color
- **Responsive Design**: Mobile-friendly layout
- **Smooth Animations**: CSS transitions and micro-interactions
- **Toast Notifications**: Non-intrusive feedback for all actions
- **Print-Ready Receipts**: Thermal printer optimized bill receipts
- **Indian Restaurant Feel**: Veg/non-veg badges, spice level indicators

## 🔧 API Endpoints

### Authentication
- `POST /api/admin/login` - Admin login

### Menu
- `GET /api/menu` - Get all menu items

### Tables
- `GET /api/tables` - Get all tables

### Bills
- `GET /api/bills` - Get bill history (optional date filter)

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard analytics

## 🌐 Real-time Events

### Socket.io Events
- `tableUpdated` - Table status changes
- `billGenerated` - New bill generated
- `transcript` - Voice transcript updates
- `voiceResult` - Voice command results

## 🎤 Voice Processing Pipeline

1. **Audio Capture**: Microphone streaming via getUserMedia
2. **WebSocket Stream**: Audio chunks sent to backend
3. **Deepgram Processing**: Real-time transcription with Hindi+English support
4. **Text Normalization**: Hindi numbers → digits, alias normalization
5. **Intent Parsing**: Extract action, table number, items, quantities
6. **Database Execution**: Update MongoDB tables/bills
7. **Real-time Updates**: Broadcast results via Socket.io

## 🏆 Hackathon Highlights

- **Zero-Typing Interface**: Complete voice-powered operations
- **Bilingual Support**: Hindi + English with number word conversion
- **Real-time Analytics**: Live dashboard with charts and metrics
- **Professional UI/UX**: Modern, responsive design with smooth animations
- **Scalable Architecture**: Clean separation of concerns and modular design
- **Production Ready**: Error handling, authentication, and data validation

## 📱 Mobile Support

The application is fully responsive and works on:
- Desktop browsers
- Tablets
- Mobile phones
- Touch devices

## 🖨️ Printing

Bill receipts are optimized for thermal printers:
- 80mm width
- Clean layout with all necessary details
- Print-friendly CSS
- One-click print functionality

## 🗺️ Project Roadmap

Current focus areas:
- [ ] **Voice-Enabled Admin Panel**: Enabling voice-driven menu management and data queries for admins.
- [ ] **Manager Dashboard Voice Port**: Adding voice status checks for managers to ask "which table is empty?".
- [ ] **Advanced NLP Handling**: Improving multi-item command parsing.
- [ ] **Native Mobile App**: Porting the waiter interface to React Native.

## 🐛 Troubleshooting

### Common Issues

1. **Voice not working**
   - Check microphone permissions
   - Verify Deepgram API key
   - Ensure WebSocket connection (port 5001)

2. **Database connection issues**
   - Verify MongoDB is running
   - Check MONGODB_URI in .env file

3. **Socket.io connection issues**
   - Ensure backend is running on port 5000
   - Check CORS settings

4. **Images not loading**
   - Unsplash API requires internet connection
   - Check imageKeyword values in database

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **Deepgram** for providing excellent speech-to-text API
- **Unsplash** for beautiful food photography
- **TailwindCSS** for the amazing utility-first CSS framework
- **Socket.io** for seamless real-time communication

---

Built with ❤️ for the hackathon competition. Enjoy the future of restaurant management!
