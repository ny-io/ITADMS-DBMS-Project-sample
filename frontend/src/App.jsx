import { useEffect, useMemo, useRef, useState } from 'react'

// Backend API address (offline fallback active if offline)
const API = 'http://localhost:5000'

const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN')

// Official Google multi-color G icon
function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ verticalAlign: 'middle' }}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  )
}

// Curated transit routes and hotels for all cities in the ITADMS database
const CITIES_CATALOG = [
  {
    city_id: 1,
    city_name: 'Mussoorie',
    state: 'Uttarakhand',
    city_type: 'Hill',
    avg_daily_expense: 1500,
    routes: [
      { mode: 'Bus', name: 'Volvo A/C Sleeper', fare: 700, duration: '7h 30m', hub: 'ISBT Kashmiri Gate' },
      { mode: 'Train', name: 'Dehradun Shatabdi Express', fare: 1150, duration: '5h 45m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'IndiGo (Jolly Grant Airport)', fare: 3400, duration: '1h 10m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Hilltop Budget Inn', price: 1400, rating: 3.8, star: 2 },
      { tier: 'Standard', name: 'Mall Road Mountain Inn', price: 3000, rating: 4.4, star: 3 },
      { tier: 'Luxury', name: 'JW Marriott Walnut Grove', price: 6800, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 11, attraction_name: 'Kempty Falls', entry_fee: 50 },
      { attraction_id: 12, attraction_name: 'Gun Hill Ropeway', entry_fee: 150 },
      { attraction_id: 13, attraction_name: 'Camel Back Road', entry_fee: 0 },
    ],
  },
  {
    city_id: 2,
    city_name: 'Jaipur',
    state: 'Rajasthan',
    city_type: 'Heritage',
    avg_daily_expense: 1200,
    routes: [
      { mode: 'Bus', name: 'RSRTC Goldline A/C', fare: 550, duration: '5h 00m', hub: 'Bikaner House / ISBT' },
      { mode: 'Train', name: 'Vande Bharat Express', fare: 980, duration: '4h 15m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'Air India Express', fare: 2800, duration: '55m', hub: 'IGI Airport T3' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Pink City Heritage Stay', price: 1100, rating: 3.9, star: 2 },
      { tier: 'Standard', name: 'Hawa Mahal Heritage Haveli', price: 2400, rating: 4.5, star: 3 },
      { tier: 'Luxury', name: 'Rambagh Palace Heritage', price: 5800, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 21, attraction_name: 'Amber Fort', entry_fee: 100 },
      { attraction_id: 22, attraction_name: 'Hawa Mahal', entry_fee: 50 },
      { attraction_id: 23, attraction_name: 'City Palace', entry_fee: 200 },
    ],
  },
  {
    city_id: 3,
    city_name: 'Goa',
    state: 'Goa',
    city_type: 'Beach',
    avg_daily_expense: 1800,
    routes: [
      { mode: 'Bus', name: 'Multi-Axle Luxury Sleeper', fare: 1100, duration: '12h 00m', hub: 'Interstate Hub' },
      { mode: 'Train', name: 'Tejas Express', fare: 1650, duration: '8h 20m', hub: 'Madgaon Junction' },
      { mode: 'Flight', name: 'Akasa Air / IndiGo', fare: 4200, duration: '1h 15m', hub: 'Dabolim / Mopa Airport' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Baga Backpacker Beach Stay', price: 1500, rating: 4.0, star: 2 },
      { tier: 'Standard', name: 'Calangute Palm Beach Resort', price: 3500, rating: 4.6, star: 3 },
      { tier: 'Luxury', name: 'Taj Exotica Coastal Resort', price: 8200, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 31, attraction_name: 'Dudhsagar Waterfalls', entry_fee: 110 },
      { attraction_id: 32, attraction_name: 'Fort Aguada', entry_fee: 25 },
      { attraction_id: 33, attraction_name: 'Basilica of Bom Jesus', entry_fee: 0 },
    ],
  },
  {
    city_id: 4,
    city_name: 'Manali',
    state: 'Himachal Pradesh',
    city_type: 'Hill',
    avg_daily_expense: 1600,
    routes: [
      { mode: 'Bus', name: 'HRTC Himsuta Volvo A/C', fare: 1200, duration: '13h 30m', hub: 'ISBT Kashmiri Gate' },
      { mode: 'Train', name: 'Shatabdi to Chandigarh + Cab', fare: 1450, duration: '7h 00m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'Alliance Air (Bhuntar)', fare: 6500, duration: '1h 20m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Beas View Pine Cottage', price: 1300, rating: 4.1, star: 2 },
      { tier: 'Standard', name: 'Solang Valley Pine Lodge', price: 3200, rating: 4.5, star: 3 },
      { tier: 'Luxury', name: 'Span Resort & Spa', price: 7500, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 41, attraction_name: 'Hadimba Temple', entry_fee: 20 },
      { attraction_id: 42, attraction_name: 'Solang Valley Pass', entry_fee: 50 },
      { attraction_id: 43, attraction_name: 'Rohtang Pass Viewpoint', entry_fee: 500 },
    ],
  },
  {
    city_id: 5,
    city_name: 'Rishikesh',
    state: 'Uttarakhand',
    city_type: 'Adventure',
    avg_daily_expense: 1100,
    routes: [
      { mode: 'Bus', name: 'Janrath A/C Coach', fare: 650, duration: '6h 00m', hub: 'ISBT Anand Vihar' },
      { mode: 'Train', name: 'Yoga Express', fare: 1050, duration: '4h 50m', hub: 'Old Delhi Rly Stn' },
      { mode: 'Flight', name: 'Dehradun Jolly Grant Link', fare: 3200, duration: '1h 00m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Tapovan Backpacker Stay', price: 1000, rating: 4.2, star: 2 },
      { tier: 'Standard', name: 'Ganga View Yoga Retreat', price: 2200, rating: 4.6, star: 3 },
      { tier: 'Luxury', name: 'Ananda in the Himalayas', price: 5400, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 51, attraction_name: 'Ram Jhula & Laxman Jhula', entry_fee: 0 },
      { attraction_id: 52, attraction_name: 'Triveni Ghat Aarti', entry_fee: 0 },
      { attraction_id: 53, attraction_name: 'White Water River Rafting', entry_fee: 600 },
    ],
  },
  {
    city_id: 6,
    city_name: 'Varanasi',
    state: 'Uttar Pradesh',
    city_type: 'Religious',
    avg_daily_expense: 900,
    routes: [
      { mode: 'Bus', name: 'UPSRTC Sleeper Coach', fare: 1250, duration: '14h 00m', hub: 'ISBT Anand Vihar' },
      { mode: 'Train', name: 'Vande Bharat Express', fare: 1850, duration: '8h 00m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'Direct Indigo Flight', fare: 4600, duration: '1h 25m', hub: 'IGI Airport T3' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Ghats Bliss Heritage Stay', price: 900, rating: 4.0, star: 2 },
      { tier: 'Standard', name: 'Kashi Heritage Palace', price: 1900, rating: 4.5, star: 3 },
      { tier: 'Luxury', name: 'BrijRama Palace Heritage', price: 4800, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 61, attraction_name: 'Dashashwamedh Ghat Aarti', entry_fee: 0 },
      { attraction_id: 62, attraction_name: 'Kashi Vishwanath Temple', entry_fee: 0 },
      { attraction_id: 63, attraction_name: 'Sarnath Archaeological Site', entry_fee: 25 },
    ],
  },
  {
    city_id: 7,
    city_name: 'Udaipur',
    state: 'Rajasthan',
    city_type: 'Heritage',
    avg_daily_expense: 1400,
    routes: [
      { mode: 'Bus', name: 'RSRTC Volvo A/C', fare: 900, duration: '11h 30m', hub: 'Bikaner House' },
      { mode: 'Train', name: 'Chetak Express', fare: 1350, duration: '12h 15m', hub: 'Delhi Sarai Rohilla' },
      { mode: 'Flight', name: 'Air India / IndiGo', fare: 3900, duration: '1h 20m', hub: 'IGI Airport T3' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Lake Pichola Haveli Lodge', price: 1200, rating: 4.0, star: 2 },
      { tier: 'Standard', name: 'Fateh Sagar View Hotel', price: 2600, rating: 4.5, star: 3 },
      { tier: 'Luxury', name: 'The Leela Palace Udaipur', price: 7800, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 71, attraction_name: 'City Palace Udaipur', entry_fee: 300 },
      { attraction_id: 72, attraction_name: 'Lake Pichola Boat Ride', entry_fee: 400 },
      { attraction_id: 73, attraction_name: 'Saheliyon-ki-Bari', entry_fee: 50 },
    ],
  },
  {
    city_id: 8,
    city_name: 'Shimla',
    state: 'Himachal Pradesh',
    city_type: 'Hill',
    avg_daily_expense: 1300,
    routes: [
      { mode: 'Bus', name: 'HRTC Superfast Volvo', fare: 950, duration: '8h 30m', hub: 'ISBT Kashmiri Gate' },
      { mode: 'Train', name: 'Himalayan Queen Toy Train Link', fare: 1200, duration: '9h 10m', hub: 'New Delhi / Kalka' },
      { mode: 'Flight', name: 'Alliance Air (Jubbarhatti)', fare: 5200, duration: '1h 10m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Ridge View Cozy Cottage', price: 1100, rating: 3.9, star: 2 },
      { tier: 'Standard', name: 'Mall Road Pine Heritage', price: 2800, rating: 4.4, star: 3 },
      { tier: 'Luxury', name: 'Wildflower Hall Oberoi', price: 7200, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 81, attraction_name: 'The Ridge & Mall Road', entry_fee: 0 },
      { attraction_id: 82, attraction_name: 'Jakhoo Temple Ropeway', entry_fee: 250 },
      { attraction_id: 83, attraction_name: 'Kufri Nature Park', entry_fee: 50 },
    ],
  },
  {
    city_id: 9,
    city_name: 'Agra',
    state: 'Uttar Pradesh',
    city_type: 'Heritage',
    avg_daily_expense: 1000,
    routes: [
      { mode: 'Bus', name: 'Yamuna Expressway Express Bus', fare: 350, duration: '3h 30m', hub: 'ISBT Anand Vihar' },
      { mode: 'Train', name: 'Gatimaan Express (160 km/h)', fare: 750, duration: '1h 40m', hub: 'Hazrat Nizamuddin' },
      { mode: 'Flight', name: 'Kheria Airport Feeder', fare: 2400, duration: '45m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Taj Ganj Heritage Inn', price: 800, rating: 3.8, star: 2 },
      { tier: 'Standard', name: 'Crystal Sarovar Premiere', price: 2100, rating: 4.3, star: 3 },
      { tier: 'Luxury', name: 'Oberoi Amarvilas Taj View', price: 6500, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 91, attraction_name: 'Taj Mahal Monument', entry_fee: 50 },
      { attraction_id: 92, attraction_name: 'Agra Fort', entry_fee: 50 },
      { attraction_id: 93, attraction_name: 'Mehtab Bagh Garden', entry_fee: 25 },
    ],
  },
  {
    city_id: 10,
    city_name: 'Amritsar',
    state: 'Punjab',
    city_type: 'Religious',
    avg_daily_expense: 950,
    routes: [
      { mode: 'Bus', name: 'PUNBUS Goldline Volvo', fare: 800, duration: '9h 00m', hub: 'ISBT Kashmiri Gate' },
      { mode: 'Train', name: 'Amritsar Shatabdi Express', fare: 1250, duration: '6h 15m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'IndiGo / SpiceJet Direct', fare: 3100, duration: '1h 05m', hub: 'IGI Airport T2' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Golden Temple Heritage Inn', price: 850, rating: 4.1, star: 2 },
      { tier: 'Standard', name: 'Hyatt Regency Amritsar', price: 2300, rating: 4.6, star: 4 },
      { tier: 'Luxury', name: 'Taj Swarna Amritsar', price: 5200, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 101, attraction_name: 'Golden Temple (Harmandir Sahib)', entry_fee: 0 },
      { attraction_id: 102, attraction_name: 'Jallianwala Bagh Memorial', entry_fee: 0 },
      { attraction_id: 103, attraction_name: 'Attari-Wagah Border Ceremony', entry_fee: 0 },
    ],
  },
  {
    city_id: 11,
    city_name: 'Ooty',
    state: 'Tamil Nadu',
    city_type: 'Hill',
    avg_daily_expense: 1400,
    routes: [
      { mode: 'Bus', name: 'KSRTC Airavat Club Class', fare: 1400, duration: '14h 00m', hub: 'Bangalore / Coimbatore Hub' },
      { mode: 'Train', name: 'Nilgiri Mountain Heritage Railway', fare: 1800, duration: '11h 30m', hub: 'Mettupalayam Junction' },
      { mode: 'Flight', name: 'Flight to Coimbatore + Taxi', fare: 5800, duration: '2h 45m', hub: 'IGI Airport T3' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Nilgiri Pine Guest House', price: 1200, rating: 3.9, star: 2 },
      { tier: 'Standard', name: 'Botanical Garden Heritage Stay', price: 2700, rating: 4.4, star: 3 },
      { tier: 'Luxury', name: 'Savoy - IHCL SeleQtions', price: 6900, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 111, attraction_name: 'Government Botanical Garden', entry_fee: 50 },
      { attraction_id: 112, attraction_name: 'Ooty Lake Boating', entry_fee: 120 },
      { attraction_id: 113, attraction_name: 'Doddabetta Peak View', entry_fee: 30 },
    ],
  },
  {
    city_id: 12,
    city_name: 'Mumbai',
    state: 'Maharashtra',
    city_type: 'City',
    avg_daily_expense: 2000,
    routes: [
      { mode: 'Bus', name: 'National Highway Sleeper', fare: 2100, duration: '24h 00m', hub: 'Interstate Terminal' },
      { mode: 'Train', name: 'Mumbai Rajdhani Express', fare: 2400, duration: '16h 00m', hub: 'New Delhi Rly Stn' },
      { mode: 'Flight', name: 'Direct Non-Stop Flight', fare: 4900, duration: '2h 10m', hub: 'IGI Airport T3' },
    ],
    hotels: [
      { tier: 'Budget', name: 'Colaba Heritage Budget Inn', price: 1800, rating: 4.0, star: 2 },
      { tier: 'Standard', name: 'Marine Drive Sea View Hotel', price: 4200, rating: 4.6, star: 4 },
      { tier: 'Luxury', name: 'The Taj Mahal Palace Mumbai', price: 9500, rating: 4.9, star: 5 },
    ],
    attractions: [
      { attraction_id: 121, attraction_name: 'Gateway of India', entry_fee: 0 },
      { attraction_id: 122, attraction_name: 'Elephanta Caves Ferry', entry_fee: 260 },
      { attraction_id: 123, attraction_name: 'Marine Drive Promenade', entry_fee: 0 },
    ],
  },
]

// Initial historical trip records matching the TRIPS table
const INITIAL_TRIPS = [
  {
    trip_id: 101,
    user_id: 1,
    dest_city_id: 2,
    city_name: 'Jaipur',
    state: 'Rajasthan',
    city_type: 'Heritage',
    start_date: '2024-10-14',
    num_people: 2,
    nights: 3,
    mode: 'Train',
    route_name: 'Vande Bharat Express',
    hotel_name: 'Hawa Mahal Heritage Haveli',
    hotel_tier: 'Standard',
    budget_limit: 25000,
    total_cost: 20720,
  },
  {
    trip_id: 102,
    user_id: 1,
    dest_city_id: 3,
    city_name: 'Goa',
    state: 'Goa',
    city_type: 'Beach',
    start_date: '2024-12-22',
    num_people: 2,
    nights: 4,
    mode: 'Flight',
    route_name: 'Akasa Air / IndiGo',
    hotel_name: 'Calangute Palm Beach Resort',
    hotel_tier: 'Standard',
    budget_limit: 50000,
    total_cost: 48800,
  },
  {
    trip_id: 103,
    user_id: 1,
    dest_city_id: 1,
    city_name: 'Mussoorie',
    state: 'Uttarakhand',
    city_type: 'Hill',
    start_date: '2024-06-10',
    num_people: 3,
    nights: 2,
    mode: 'Bus',
    route_name: 'Volvo A/C Sleeper',
    hotel_name: 'Mall Road Mountain Inn',
    hotel_tier: 'Standard',
    budget_limit: 22000,
    total_cost: 23700,
  },
]

// Initial itemized expenses matching the EXPENSES table
const INITIAL_EXPENSES = [
  { expense_id: 1001, trip_id: 101, category: 'Travel', description: 'Train: Vande Bharat Express (Return for 2 travellers)', amount: 3920, currency: 'INR' },
  { expense_id: 1002, trip_id: 101, category: 'Stay', description: 'Hotel: Hawa Mahal Haveli (3 nights Standard tier)', amount: 7200, currency: 'INR' },
  { expense_id: 1003, trip_id: 101, category: 'Daily', description: 'Meals & Local auto/rickshaw transport (4 days × 2 pax)', amount: 9600, currency: 'INR' },
  { expense_id: 1004, trip_id: 102, category: 'Travel', description: 'Flight: Return Tickets to Goa (2 travellers)', amount: 16800, currency: 'INR' },
  { expense_id: 1005, trip_id: 102, category: 'Stay', description: 'Hotel: Calangute Palm Beach Resort (4 nights)', amount: 14000, currency: 'INR' },
  { expense_id: 1006, trip_id: 102, category: 'Daily', description: 'Beach dining, scooter rent & food (5 days × 2 pax)', amount: 18000, currency: 'INR' },
  { expense_id: 1007, trip_id: 103, category: 'Travel', description: 'Bus: Volvo A/C Sleeper (Return for 3 travellers)', amount: 4200, currency: 'INR' },
  { expense_id: 1008, trip_id: 103, category: 'Stay', description: 'Hotel: Mall Road Mountain Inn (2 nights)', amount: 6000, currency: 'INR' },
  { expense_id: 1009, trip_id: 103, category: 'Daily', description: 'Hill station meals, ropeway & local transport (3 days × 3 pax)', amount: 13500, currency: 'INR' },
]

const STEPS = [
  { title: 'Choose where you are going', text: 'Select any destination to load real transit fares and verified hotel tariffs.' },
  { title: 'Pick how you travel and where you stay', text: 'Select your preferred way (Bus, Train, Flight) and stay tier (Budget, Standard, Luxury).' },
  { title: 'Check budget limits & save to history', text: 'See live cost balance against your target budget, then save to your previous trip history.' },
]

/* ---------- Google OAuth Login Modal / Screen ---------- */
function GoogleOAuthModal({ isOpen, onClose, onLogin, currentUser, onLogout }) {
  const [customEmail, setCustomEmail] = useState('')
  const [customName, setCustomName] = useState('')
  const [showCustom, setShowCustom] = useState(false)

  if (!isOpen) return null

  const PRESET_ACCOUNTS = [
    {
      name: 'Rohit Sharma',
      email: 'rohit.sharma@gmail.com',
      initial: 'R',
      avatarBg: '#ea4335',
    },
    {
      name: 'JKLU Student Portal',
      email: 'student.itadms@jklu.edu.in',
      initial: 'J',
      avatarBg: '#1a73e8',
    },
  ]

  const handleSelectPreset = (acc) => {
    onLogin({
      name: acc.name,
      email: acc.email,
      provider: 'Google',
      avatarInitial: acc.initial,
      signedInAt: new Date().toLocaleTimeString(),
    })
  }

  const handleCustomSubmit = (e) => {
    e.preventDefault()
    if (!customEmail.trim()) return
    const name = customName.trim() || customEmail.split('@')[0]
    onLogin({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email: customEmail.trim(),
      provider: 'Google',
      avatarInitial: name.charAt(0).toUpperCase(),
      signedInAt: new Date().toLocaleTimeString(),
    })
  }

  return (
    <div className="oauth-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="oauth-title">
      <div className="oauth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="oauth-card-body">
          <div className="oauth-google-brand">
            <GoogleIcon size={28} />
            <h2 id="oauth-title">Sign in with Google</h2>
          </div>

          <p className="oauth-subtitle">
            to continue to <strong>ITADMS Travel & DB Portal</strong>
          </p>

          {currentUser ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ fontSize: '1rem', fontWeight: 600, color: '#202124' }}>
                You are currently signed in as:
              </div>
              <div style={{ margin: '8px 0', color: '#5f6368', fontSize: '0.9rem' }}>
                <strong>{currentUser.name}</strong> ({currentUser.email})
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px' }}>
                <button type="button" className="oauth-btn-submit" onClick={onClose}>
                  Continue to App
                </button>
                <button
                  type="button"
                  style={{ background: '#fce8e6', color: '#c5221f', border: 'none', padding: '9px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                  onClick={onLogout}
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="oauth-account-list">
                {PRESET_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    className="oauth-account-btn"
                    onClick={() => handleSelectPreset(acc)}
                  >
                    <div className="oauth-avatar" style={{ background: acc.avatarBg }}>
                      {acc.initial}
                    </div>
                    <div className="oauth-account-info">
                      <span className="oauth-account-name">{acc.name}</span>
                      <span className="oauth-account-email">{acc.email}</span>
                    </div>
                  </button>
                ))}
              </div>

              {!showCustom ? (
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#1a73e8', fontWeight: 600, fontSize: '0.88rem', cursor: 'pointer', padding: '4px 0' }}
                  onClick={() => setShowCustom(true)}
                >
                  + Use another Google account
                </button>
              ) : (
                <form className="oauth-custom-form" onSubmit={handleCustomSubmit}>
                  <div style={{ marginBottom: '10px' }}>
                    <label htmlFor="oauth-custom-name" style={{ display: 'block', fontSize: '0.78rem', color: '#5f6368', marginBottom: '4px' }}>
                      Full Name
                    </label>
                    <input
                      id="oauth-custom-name"
                      type="text"
                      className="oauth-input"
                      placeholder="e.g. Priyanshu Rao"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                    />
                  </div>
                  <div style={{ marginBottom: '10px' }}>
                    <label htmlFor="oauth-custom-email" style={{ display: 'block', fontSize: '0.78rem', color: '#5f6368', marginBottom: '4px' }}>
                      Google Email address
                    </label>
                    <input
                      id="oauth-custom-email"
                      type="email"
                      required
                      className="oauth-input"
                      placeholder="name@gmail.com"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                    />
                  </div>
                  <div className="oauth-actions">
                    <button type="button" className="oauth-btn-cancel" onClick={() => setShowCustom(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="oauth-btn-submit">
                      Sign In
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        <div className="oauth-footer">
          <span>English (United States)</span>
          <div style={{ display: 'flex', gap: '12px' }}>
            <span>Help</span>
            <span>Privacy</span>
            <span>Terms</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- 3D tilt: the element leans toward the pointer ---------- */
function Tilt({ as: Tag = 'div', max = 8, glare = true, className = '', children, ...rest }) {
  const ref = useRef(null)

  const handleMove = (e) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * (max * 2)
    const ry = (px - 0.5) * (max * 2)

    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
  }

  const handleLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <Tag
      ref={ref}
      className={`tilt ${glare ? 'glare' : ''} ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      {children}
    </Tag>
  )
}

function Stepper({ id, label, value, min, max, onChange }) {
  return (
    <div className="stepper-row">
      <span className="stepper-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="stepper" role="group" aria-labelledby={`${id}-label`}>
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </button>
        <span className="value" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </button>
      </div>
    </div>
  )
}

function Header({ authUser, onOpenLogin, onLogout }) {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <a className="brand" href="#top" aria-label="ITADMS home">
          <span className="brand-mark" aria-hidden="true">I</span>
          <span>ITADMS</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#calculator">Estimator</a>
          <a href="#destinations">Destinations</a>
          <a href="#previous-trips">Previous Trips</a>
          <a href="#sql-console">SQL Console</a>
          <a href="#schema">Schema</a>
          <a href="#how">How it works</a>

          {/* Google OAuth Login Button / Profile Pill */}
          {authUser ? (
            <div className="auth-user-badge" title={`Signed in with Google as ${authUser.email}`}>
              <span className="auth-avatar-mini">{authUser.avatarInitial || authUser.name.charAt(0)}</span>
              <span style={{ fontWeight: 600 }}>{authUser.name}</span>
              <button type="button" className="btn-signout" onClick={onLogout} title="Sign out of Google">
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-signin-google"
              onClick={onOpenLogin}
              title="Sign in with your Google account"
            >
              <GoogleIcon size={16} />
              <span>Sign in with Google</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}

/* ---------- Upgraded Hero Estimator with choose the way, hotel tier, budget limit, & save trip ---------- */
function Estimator({ cities, selectedCity, onSelectCity, onSaveTrip, justSelected, savedToast }) {
  const [people, setPeople] = useState(2)
  const [nights, setNights] = useState(2)
  const [budget, setBudget] = useState(20000)
  const [modeIdx, setModeIdx] = useState(0) // 0: Bus, 1: Train, 2: Flight ("the way")
  const [hotelTier, setHotelTier] = useState('Standard') // Budget, Standard, Luxury ("the expensive one")

  // Ensure cities is always a safe array
  const safeCities = Array.isArray(cities) && cities.length > 0 ? cities : CITIES_CATALOG

  // Safely find the selected city with full routes and hotels
  const city = useMemo(() => {
    if (selectedCity && selectedCity.city_name) {
      const found = safeCities.find(
        (c) =>
          String(c.city_id) === String(selectedCity.city_id) ||
          c.city_name.toLowerCase() === selectedCity.city_name.toLowerCase()
      )
      if (found) return found
    }
    return safeCities[0] || CITIES_CATALOG[0]
  }, [selectedCity, safeCities])

  // Guaranteed fallback routes and hotels
  const routes = (city && Array.isArray(city.routes) && city.routes.length > 0)
    ? city.routes
    : CITIES_CATALOG[0].routes

  const hotels = (city && Array.isArray(city.hotels) && city.hotels.length > 0)
    ? city.hotels
    : CITIES_CATALOG[0].hotels

  const days = nights + 1
  const activeRoute = routes[modeIdx] || routes[0]
  const activeHotel = hotels.find((h) => h.tier === hotelTier) || hotels[1] || hotels[0]

  const transport = activeRoute.fare * 2 * people
  const hotelCost = activeHotel.price * nights
  const daily = (city.avg_daily_expense || 1200) * days * people
  const total = transport + hotelCost + daily
  const balance = budget - total
  const within = balance >= 0

  const handleSaveCurrentTrip = () => {
    onSaveTrip({
      dest_city_id: city.city_id,
      city_name: city.city_name,
      state: city.state,
      city_type: city.city_type,
      start_date: new Date().toISOString().split('T')[0],
      num_people: people,
      nights: nights,
      mode: activeRoute.mode,
      route_name: activeRoute.name,
      hotel_name: activeHotel.name,
      hotel_tier: activeHotel.tier,
      budget_limit: budget,
      total_cost: total,
      expensesBreakdown: [
        {
          category: 'Travel',
          description: `${activeRoute.mode}: ${activeRoute.name} (${activeRoute.duration}, return for ${people} pax)`,
          amount: transport,
        },
        {
          category: 'Stay',
          description: `Hotel: ${activeHotel.name} (${activeHotel.tier} tier • ${nights} nights)`,
          amount: hotelCost,
        },
        {
          category: 'Daily',
          description: `Food, local transit & sightseeing (${days} days × ${people} pax)`,
          amount: daily,
        },
      ],
    })
  }

  return (
    <section
      className={`receipt ${justSelected ? 'pulse-highlight' : ''}`}
      id="calculator"
      aria-labelledby="receipt-title"
    >
      {justSelected && (
        <div className="calculator-flash-badge">
          <span>✨ Loaded <strong>{city.city_name}</strong> into 3D Calculator!</span>
          <span>{city.city_type} • {city.state}</span>
        </div>
      )}

      <div className="receipt-top">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
          <h2 id="receipt-title">Delhi to {city.city_name}</h2>
          <span className={`tag type-${(city.city_type || 'city').toLowerCase()}`}>{city.city_type}</span>
        </div>
        <p>{days} days, {nights} nights • {city.state}</p>
      </div>

      <div className="receipt-controls">
        {/* Choose Destination Dropdown */}
        <div className="receipt-field">
          <label htmlFor="hero-dest-select" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Destination City</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--rail)', fontWeight: 600 }}>
              {safeCities.length} destinations available
            </span>
          </label>
          <select
            id="hero-dest-select"
            className="receipt-select"
            value={city.city_id}
            onChange={(e) => {
              const found = safeCities.find((c) => String(c.city_id) === String(e.target.value))
              if (found) onSelectCity(found)
            }}
          >
            {safeCities.map((c) => (
              <option
                key={c.city_id}
                value={c.city_id}
                style={{ color: '#14233b', backgroundColor: '#ffffff' }}
              >
                {c.city_name} ({c.city_type} • {c.state})
              </option>
            ))}
          </select>

          {/* Quick Destination Pills for Instant 1-Click Selection */}
          <div className="dest-quick-pills" aria-label="Quick destination choices">
            {safeCities.slice(0, 7).map((c) => (
              <button
                key={c.city_id}
                type="button"
                className={`dest-quick-pill ${c.city_id === city.city_id ? 'active' : ''}`}
                onClick={() => onSelectCity(c)}
              >
                📍 {c.city_name}
              </button>
            ))}
          </div>
        </div>

        {/* Choose The Way (Transport Options) */}
        <div className="receipt-field">
          <span className="receipt-field-label">Choose the Way (Transport Mode)</span>
          <div className="receipt-choice-group">
            {routes.map((r, idx) => (
              <button
                key={r.mode}
                type="button"
                className={`receipt-pill-btn ${modeIdx === idx ? 'active' : ''}`}
                onClick={() => setModeIdx(idx)}
              >
                <span>{r.mode === 'Bus' ? '🚌 Bus' : r.mode === 'Train' ? '🚆 Train' : '✈️ Flight'}</span>
                <span className="receipt-pill-sub">{rupee(r.fare)} ({r.duration})</span>
              </button>
            ))}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '4px' }}>
            {activeRoute.name} • Departs: {activeRoute.hub}
          </div>
        </div>

        {/* Choose Where You Stay (The Expensive One: Hotel Tier) */}
        <div className="receipt-field">
          <span className="receipt-field-label">Choose Stay (Hotel Tier)</span>
          <div className="receipt-choice-group">
            {hotels.map((h) => (
              <button
                key={h.tier}
                type="button"
                className={`receipt-pill-btn ${hotelTier === h.tier ? 'active' : ''}`}
                onClick={() => setHotelTier(h.tier)}
              >
                <span>{h.tier === 'Budget' ? '🏷️ Budget' : h.tier === 'Standard' ? '🏨 Standard' : '💎 Luxury'}</span>
                <span className="receipt-pill-sub">{rupee(h.price)}/night</span>
              </button>
            ))}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '4px' }}>
            {activeHotel.name} ({activeHotel.star}★ • {activeHotel.rating} rating)
          </div>
        </div>

        {/* Budget Limit Input with Quick Presets */}
        <div className="receipt-row-grid">
          <div className="receipt-field">
            <label htmlFor="budget-input">Budget Limit (Rupees)</label>
            <input
              id="budget-input"
              type="number"
              min="1000"
              step="1000"
              className="receipt-input"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value) || 0)}
            />
          </div>
          <div className="receipt-field" style={{ justifyContent: 'flex-end' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--muted)', fontWeight: 500 }}>
              Daily living: <strong>{rupee(city.avg_daily_expense || 1200)}</strong>/day/person
            </span>
          </div>
        </div>
      </div>

      <div className="people">
        <Stepper id="hero-people" label="Travellers" value={people} min={1} max={8} onChange={setPeople} />
      </div>
      <div className="people" style={{ borderTop: '1px solid var(--line)' }}>
        <Stepper id="hero-nights" label="Nights" value={nights} min={1} max={14} onChange={setNights} />
      </div>

      <dl className="lines">
        <div>
          <dt>
            {activeRoute.mode} ({activeRoute.name}) both ways
            <small>{rupee(activeRoute.fare)} × 2 × {people} travellers</small>
          </dt>
          <dd>{rupee(transport)}</dd>
        </div>
        <div>
          <dt>
            {activeHotel.name} ({activeHotel.tier})
            <small>{rupee(activeHotel.price)} × {nights} nights</small>
          </dt>
          <dd>{rupee(hotelCost)}</dd>
        </div>
        <div>
          <dt>
            Food and local travel
            <small>{rupee(city.avg_daily_expense || 1200)} × {days} days × {people} travellers</small>
          </dt>
          <dd>{rupee(daily)}</dd>
        </div>
      </dl>

      <div className="receipt-total" aria-live="polite">
        <div>
          <span>Estimated total</span>
          <strong>{rupee(total)}</strong>
        </div>
        <div className={within ? 'verdict ok' : 'verdict over'}>
          {within ? `Within budget, ${rupee(balance)} to spare` : `Over budget by ${rupee(-balance)}`}
          <small>Budget {rupee(budget)}</small>
        </div>
      </div>

      {/* Save Trip to Previous Trips */}
      <div className="receipt-save-row">
        <button type="button" className="btn-save-trip" onClick={handleSaveCurrentTrip}>
          💾 Save this Trip to Previous Trips
        </button>
      </div>

      {savedToast && (
        <div className="saved-toast-msg">
          <span>✓ {savedToast}</span>
          <a href="#previous-trips">View Trips ↓</a>
        </div>
      )}
    </section>
  )
}

function Hero({ cities, selectedCity, onSelectCity, onSaveTrip, justSelected, savedToast, authUser, onOpenLogin }) {
  return (
    <div className="hero-band" id="top">
      <div className="wrap hero">
        <div className="hero-copy">
          <h1>Know what your trip costs before you book it.</h1>
          <p className="lead">
            ITADMS manages travel transit routes, accommodation tiers, and daily living costs in a unified relational schema.
            Pick your way, customize hotel tiers, set your budget limit, and record trips into your expense history.
          </p>
          <div className="actions">
            <a className="btn primary" href="#destinations">Choose a destination</a>
            <a className="btn" href="#previous-trips">View previous trips</a>
            {!authUser ? (
              <button type="button" className="btn" onClick={onOpenLogin} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <GoogleIcon size={16} />
                <span>Sign in with Google</span>
              </button>
            ) : (
              <a className="btn" href="#sql-console">Run SQL queries</a>
            )}
          </div>
        </div>
        <Tilt className="scene" max={7} glare={false}>
          <span className="tile tile-2" aria-hidden="true" />
          <span className="tile tile-1" aria-hidden="true" />
          <Estimator
            cities={cities}
            selectedCity={selectedCity}
            onSelectCity={onSelectCity}
            onSaveTrip={onSaveTrip}
            justSelected={justSelected}
            savedToast={savedToast}
          />
        </Tilt>
      </div>
    </div>
  )
}

/* ---------- Destinations (Clean, clickable cards without inner boxes) ---------- */
function Destinations({ cities, selectedCity, onSelectCity }) {
  const [filter, setFilter] = useState('All')

  const safeCities = Array.isArray(cities) && cities.length > 0 ? cities : CITIES_CATALOG
  const types = useMemo(() => ['All', ...new Set(safeCities.map((c) => c.city_type))], [safeCities])
  const shown = safeCities.filter((c) => filter === 'All' || c.city_type === filter)

  return (
    <section className="section wrap" id="destinations">
      <div className="section-head">
        <h2>Where do you want to go?</h2>
        <p>Click any destination to immediately visit and load it into the 3D Calculator.</p>
      </div>

      <div className="chips" role="group" aria-label="Filter by type of place">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            className={t === filter ? 'chip on' : 'chip'}
            aria-pressed={t === filter}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <ul className="cities">
        {shown.map((c) => {
          const isSelected = selectedCity && selectedCity.city_id === c.city_id
          return (
            <li key={c.city_id}>
              <Tilt
                as="div"
                max={9}
                className={`city type-${(c.city_type || 'city').toLowerCase()} ${isSelected ? 'active-in-calc' : ''}`}
                onClick={() => onSelectCity(c)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectCity(c)
                  }
                }}
                aria-label={`Select ${c.city_name} in calculator`}
              >
                <div className="lift">
                  <div className="city-top-row">
                    <span className="tag">{c.city_type}</span>
                    {isSelected && <span className="active-badge">✓ Active in Calculator</span>}
                  </div>
                  <span className="city-name">{c.city_name}</span>
                  <span className="state">{c.state}</span>
                  <span className="spend">
                    <strong>{rupee(c.avg_daily_expense)}</strong> per person per day
                  </span>
                  <span className="city-click-hint">Click to load in 3D Calculator ↑</span>
                </div>
              </Tilt>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- Previous Trips with Itemized Expenses Section ---------- */
function PreviousTrips({ trips, expenses, onDeleteTrip, onResetTrips, authUser, onOpenLogin }) {
  const [expandedTripId, setExpandedTripId] = useState(null)
  const [filterType, setFilterType] = useState('All')

  const types = useMemo(() => ['All', ...new Set(trips.map((t) => t.city_type))], [trips])
  const filtered = trips.filter((t) => filterType === 'All' || t.city_type === filterType)

  const totalSpent = useMemo(() => trips.reduce((acc, t) => acc + t.total_cost, 0), [trips])
  const avgCost = trips.length > 0 ? Math.round(totalSpent / trips.length) : 0
  const totalSaved = useMemo(() => {
    return trips.reduce((acc, t) => {
      const diff = (t.budget_limit || 0) - t.total_cost
      return diff > 0 ? acc + diff : acc
    }, 0)
  }, [trips])

  return (
    <section className="section wrap" id="previous-trips">
      <div className="section-head">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2>Previous Trips with Expenses</h2>
            <p>
              Review past travel itineraries, transport choices, accommodation tiers, and itemized receipts from the ITADMS database.
              {authUser && (
                <span style={{ display: 'inline-block', marginLeft: '6px', color: 'var(--rail)', fontWeight: 600 }}>
                  • Logged in as {authUser.name} ({authUser.email})
                </span>
              )}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {!authUser && (
              <button type="button" className="btn-signin-google" onClick={onOpenLogin}>
                <GoogleIcon size={14} />
                <span>Sync with Google</span>
              </button>
            )}
            <button type="button" className="btn-sql-reset" onClick={onResetTrips} title="Reset to initial sample trip history">
              Reset History
            </button>
          </div>
        </div>
      </div>

      {/* Aggregate Stats Bar */}
      <div className="trips-stats-bar">
        <div className="trips-stat-box">
          <span className="trips-stat-label">Total Trips Logged</span>
          <span className="trips-stat-val">{trips.length}</span>
        </div>
        <div className="trips-stat-box">
          <span className="trips-stat-label">Total Expenses Logged</span>
          <span className="trips-stat-val">{rupee(totalSpent)}</span>
        </div>
        <div className="trips-stat-box">
          <span className="trips-stat-label">Average Trip Cost</span>
          <span className="trips-stat-val">{rupee(avgCost)}</span>
        </div>
        <div className="trips-stat-box">
          <span className="trips-stat-label">Budget Savings</span>
          <span className="trips-stat-val" style={{ color: 'var(--pine)' }}>+{rupee(totalSaved)}</span>
        </div>
      </div>

      {/* Filter by Category */}
      <div className="chips" role="group" aria-label="Filter previous trips">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            className={t === filterType ? 'chip on' : 'chip'}
            onClick={() => setFilterType(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* List of Previous Trips */}
      {filtered.length === 0 ? (
        <div className="note" style={{ textAlign: 'center', padding: '32px' }}>
          <p>No previous trips match this filter. Save a trip from the 3D Calculator above to add it here!</p>
        </div>
      ) : (
        <div className="trips-list">
          {filtered.map((t) => {
            const isExpanded = expandedTripId === t.trip_id
            const tripExpenses = expenses.filter((e) => e.trip_id === t.trip_id)
            const balance = (t.budget_limit || 0) - t.total_cost
            const within = balance >= 0

            return (
              <div
                key={t.trip_id}
                className={`trip-card type-${(t.city_type || 'city').toLowerCase()}`}
              >
                <div className="trip-card-head">
                  <div>
                    <div className="trip-dest-title">
                      <span>Delhi → {t.city_name}</span>
                      <span className={`tag type-${(t.city_type || 'city').toLowerCase()}`}>
                        {t.city_type}
                      </span>
                    </div>
                    <div className="trip-meta-subtitle">
                      Travel Date: {t.start_date} • {t.num_people} travellers • {t.nights} nights ({t.nights + 1} days)
                    </div>
                  </div>

                  <div className="trip-cost-col">
                    <span className="trip-total-num">{rupee(t.total_cost)}</span>
                    <div>
                      <span className={`trip-budget-pill ${within ? 'ok' : 'over'}`}>
                        {within ? `Within Budget (${rupee(balance)} saved)` : `Over Budget by ${rupee(-balance)}`}
                      </span>
                    </div>
                  </div>
                </div>

                <dl className="trip-choices-row">
                  <div className="trip-choice-item">
                    <dt>The Way (Transport)</dt>
                    <dd>{t.mode}: {t.route_name}</dd>
                    <span className="trip-choice-sub">Return transit for {t.num_people} pax</span>
                  </div>

                  <div className="trip-choice-item">
                    <dt>Accommodation (Stay)</dt>
                    <dd>{t.hotel_name}</dd>
                    <span className="trip-choice-sub">{t.hotel_tier} tier ({t.nights} nights)</span>
                  </div>

                  <div className="trip-choice-item">
                    <dt>Budget Target</dt>
                    <dd>{rupee(t.budget_limit)}</dd>
                    <span className="trip-choice-sub">Allocated ceiling</span>
                  </div>
                </dl>

                <div className="trip-card-actions">
                  <button
                    type="button"
                    className="btn-toggle-audit"
                    onClick={() => setExpandedTripId(isExpanded ? null : t.trip_id)}
                  >
                    <span>{isExpanded ? '▲ Hide Expenses Breakdown' : '▼ View Itemized Expenses (EXPENSES Table)'}</span>
                    <span style={{ opacity: 0.7, fontSize: '0.76rem' }}>({tripExpenses.length} items)</span>
                  </button>

                  <button
                    type="button"
                    className="btn-delete-trip"
                    onClick={() => onDeleteTrip(t.trip_id)}
                    title="Remove this trip from local device history"
                  >
                    Delete Trip
                  </button>
                </div>

                {isExpanded && (
                  <div className="trip-audit-panel">
                    <div className="trip-audit-title">
                      <span>Relational EXPENSES Table for Trip #{t.trip_id}</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Audit Currency: INR (₹)</span>
                    </div>

                    <table className="audit-table">
                      <thead>
                        <tr>
                          <th>EXPENSE_ID</th>
                          <th>CATEGORY</th>
                          <th>DESCRIPTION</th>
                          <th style={{ textAlign: 'right' }}>AMOUNT</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tripExpenses.map((exp) => (
                          <tr key={exp.expense_id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{exp.expense_id}</td>
                            <td>
                              <span className={`category-tag cat-${exp.category.toLowerCase()}`}>
                                {exp.category}
                              </span>
                            </td>
                            <td>{exp.description}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{rupee(exp.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#f5f7fa', fontWeight: 800 }}>
                          <td colSpan={3} style={{ textAlign: 'right', padding: '10px 12px' }}>
                            Total Itemized Expenses:
                          </td>
                          <td style={{ textAlign: 'right', padding: '10px 12px', color: 'var(--ink)' }}>
                            {rupee(t.total_cost)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

/* ---------- Client-Side Safe SQL Query Sandbox ---------- */
function SqlConsole({ cities, trips, expenses, onUpdateCities, onUpdateTrips, onUpdateExpenses }) {
  const [query, setQuery] = useState(
    'SELECT * FROM cities WHERE avg_daily_expense <= 1500 ORDER BY avg_daily_expense ASC;'
  )
  const [result, setResult] = useState(() => ({
    type: 'SELECT',
    columns: ['city_id', 'city_name', 'state', 'city_type', 'avg_daily_expense'],
    rows: cities.slice(0, 5).map((c) => ({
      city_id: c.city_id,
      city_name: c.city_name,
      state: c.state,
      city_type: c.city_type,
      avg_daily_expense: c.avg_daily_expense,
    })),
    count: 5,
    message: 'SQL sandbox ready. Changes only affect this page on your device.',
    error: null,
  }))

  const PRESETS = [
    {
      label: 'SELECT cities with daily spend <= ₹1,500',
      sql: 'SELECT * FROM cities WHERE avg_daily_expense <= 1500 ORDER BY avg_daily_expense ASC;',
    },
    {
      label: 'SELECT all previous trips ordered by cost',
      sql: 'SELECT * FROM trips ORDER BY total_cost DESC;',
    },
    {
      label: 'SELECT itemized expenses for Stay category',
      sql: "SELECT * FROM expenses WHERE category = 'Stay';",
    },
    {
      label: 'SELECT transport routes with mode = Train',
      sql: "SELECT * FROM transport_routes WHERE mode = 'Train';",
    },
    {
      label: "UPDATE Goa daily spend to ₹2,500",
      sql: "UPDATE cities SET avg_daily_expense = 2500 WHERE city_name = 'Goa';",
    },
    {
      label: "INSERT new city Kullu (Hill)",
      sql: "INSERT INTO cities (city_name, state, city_type, avg_daily_expense) VALUES ('Kullu', 'Himachal Pradesh', 'Hill', 1350);",
    },
    {
      label: "DELETE city Mumbai from local catalog",
      sql: "DELETE FROM cities WHERE city_name = 'Mumbai';",
    },
  ]

  const handleRun = () => {
    try {
      const sql = query.trim().replace(/;+\s*$/, '')
      if (!sql) throw new Error('Please enter a SQL query.')

      const match = sql.match(/^\s*(SELECT|UPDATE|INSERT|DELETE)\b/i)
      if (!match) throw new Error('Supported statements: SELECT, UPDATE, INSERT, DELETE')
      const cmd = match[1].toUpperCase()

      const parseVal = (v) => {
        const s = v.trim()
        if ((s.startsWith("'") && s.endsWith("'")) || (s.startsWith('"') && s.endsWith('"'))) return s.slice(1, -1)
        if (!isNaN(Number(s))) return Number(s)
        return s
      }

      const evalWhere = (row, whereStr) => {
        if (!whereStr || !whereStr.trim()) return true
        const parts = whereStr.split(/\s+AND\s+/i)
        return parts.every((p) => {
          const m = p.trim().match(/^([a-zA-Z0-9_]+)\s*(=|!=|<=|>=|<|>)\s*(.+)$/i)
          if (!m) return true
          const [, col, op, rawV] = m
          const val = parseVal(rawV)
          const rowVal = row[col]
          if (rowVal === undefined) return false
          if (op === '=') return String(rowVal).toLowerCase() === String(val).toLowerCase()
          if (op === '!=') return String(rowVal).toLowerCase() !== String(val).toLowerCase()
          if (op === '<') return Number(rowVal) < Number(val)
          if (op === '<=') return Number(rowVal) <= Number(val)
          if (op === '>') return Number(rowVal) > Number(val)
          if (op === '>=') return Number(rowVal) >= Number(val)
          return true
        })
      }

      if (cmd === 'SELECT') {
        const m = sql.match(/^\s*SELECT\s+(.*?)\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+WHERE\s+(.*?))?(?:\s+ORDER\s+BY\s+([a-zA-Z0-9_]+)(?:\s+(ASC|DESC))?)?\s*$/i)
        if (!m) throw new Error('Syntax: SELECT cols FROM <table> [WHERE cond] [ORDER BY col ASC|DESC]')
        const [, colsStr, targetTable, whereStr, orderCol, orderDir] = m
        const tableName = targetTable.toLowerCase()

        let dataset = []
        if (tableName === 'cities') {
          dataset = cities.map((c) => ({
            city_id: c.city_id,
            city_name: c.city_name,
            state: c.state,
            city_type: c.city_type,
            avg_daily_expense: c.avg_daily_expense,
          }))
        } else if (tableName === 'trips') {
          dataset = trips.map((t) => ({
            trip_id: t.trip_id,
            city_name: t.city_name,
            start_date: t.start_date,
            num_people: t.num_people,
            mode: t.mode,
            hotel_tier: t.hotel_tier,
            budget_limit: t.budget_limit,
            total_cost: t.total_cost,
          }))
        } else if (tableName === 'expenses') {
          dataset = expenses.map((e) => ({
            expense_id: e.expense_id,
            trip_id: e.trip_id,
            category: e.category,
            description: e.description,
            amount: e.amount,
            currency: e.currency || 'INR',
          }))
        } else if (tableName === 'transport_routes' || tableName === 'routes') {
          dataset = cities.flatMap((c) =>
            c.routes.map((r, i) => ({
              route_id: c.city_id * 10 + i + 1,
              city_name: c.city_name,
              mode: r.mode,
              route_name: r.name,
              fare: r.fare,
              duration: r.duration,
              hub: r.hub,
            }))
          )
        } else if (tableName === 'hotels') {
          dataset = cities.flatMap((c) =>
            c.hotels.map((h, i) => ({
              hotel_id: c.city_id * 10 + i + 1,
              city_name: c.city_name,
              tier: h.tier,
              hotel_name: h.name,
              price_per_night: h.price,
              rating: h.rating,
            }))
          )
        } else {
          throw new Error(`Table '${targetTable}' not found. Available tables: cities, trips, expenses, transport_routes, hotels`)
        }

        let rows = dataset.filter((r) => evalWhere(r, whereStr))
        if (orderCol) {
          rows.sort((a, b) => {
            const va = a[orderCol]
            const vb = b[orderCol]
            if (va === undefined || vb === undefined) return 0
            const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb))
            return (orderDir || 'ASC').toUpperCase() === 'DESC' ? -cmp : cmp
          })
        }

        let columns = Object.keys(rows[0] || dataset[0] || {})
        if (colsStr.trim() !== '*') {
          const picked = colsStr.split(',').map((s) => s.trim())
          rows = rows.map((r) => {
            const obj = {}
            picked.forEach((k) => {
              obj[k] = r[k] !== undefined ? r[k] : null
            })
            return obj
          })
          columns = picked
        }

        setResult({
          type: 'SELECT',
          columns,
          rows,
          count: rows.length,
          message: `Query executed successfully on '${tableName}'. Returned ${rows.length} row(s).`,
          error: null,
        })
      } else if (cmd === 'UPDATE') {
        const m = sql.match(/^\s*UPDATE\s+([a-zA-Z0-9_]+)\s+SET\s+(.*?)(?:\s+WHERE\s+(.*?))?\s*$/i)
        if (!m) throw new Error('Syntax: UPDATE <table> SET col = val WHERE cond')
        const [, targetTable, setStr, whereStr] = m
        const tableName = targetTable.toLowerCase()

        if (tableName !== 'cities') {
          throw new Error('In-memory UPDATE is currently supported on the "cities" table.')
        }

        const assignments = setStr.split(',').map((s) => {
          const parts = s.split('=')
          return [parts[0].trim(), parseVal(parts.slice(1).join('='))]
        })

        let affected = 0
        const updated = cities.map((c) => {
          if (evalWhere(c, whereStr)) {
            affected++
            const copy = { ...c }
            assignments.forEach(([col, val]) => {
              copy[col] = val
            })
            return copy
          }
          return c
        })

        onUpdateCities(updated)
        setResult({
          type: 'UPDATE',
          columns: ['city_id', 'city_name', 'state', 'avg_daily_expense'],
          rows: updated.map((c) => ({
            city_id: c.city_id,
            city_name: c.city_name,
            state: c.state,
            avg_daily_expense: c.avg_daily_expense,
          })),
          count: affected,
          message: `UPDATE executed successfully: ${affected} row(s) updated locally.`,
          error: null,
        })
      } else if (cmd === 'INSERT') {
        const m = sql.match(/^\s*INSERT\s+INTO\s+([a-zA-Z0-9_]+)\s*\((.*?)\)\s*VALUES\s*\((.*?)\)\s*$/i)
        if (!m) throw new Error('Syntax: INSERT INTO cities (cols...) VALUES (vals...)')
        const [, targetTable, colsStr, valsStr] = m
        const tableName = targetTable.toLowerCase()

        if (tableName !== 'cities') {
          throw new Error('In-memory INSERT is currently supported on the "cities" table.')
        }

        const cols = colsStr.split(',').map((s) => s.trim())
        const vals = valsStr.split(',').map((s) => parseVal(s))

        const newRow = {
          city_id: cities.length > 0 ? Math.max(...cities.map((c) => c.city_id)) + 1 : 1,
          city_name: 'New City',
          state: 'State',
          city_type: 'Heritage',
          avg_daily_expense: 1200,
          routes: [
            { mode: 'Bus', name: 'Express Bus', fare: 600, duration: '6h 00m', hub: 'ISBT' },
            { mode: 'Train', name: 'Express Train', fare: 950, duration: '5h 00m', hub: 'Central Station' },
            { mode: 'Flight', name: 'Connecting Flight', fare: 3200, duration: '1h 30m', hub: 'Airport' },
          ],
          hotels: [
            { tier: 'Budget', name: 'City Budget Stay', price: 1000, rating: 3.8, star: 2 },
            { tier: 'Standard', name: 'Grand Central Hotel', price: 2400, rating: 4.4, star: 3 },
            { tier: 'Luxury', name: 'Royal Heritage Resort', price: 5500, rating: 4.8, star: 5 },
          ],
          attractions: [{ attraction_id: 991, attraction_name: 'City Square & Center', entry_fee: 0 }],
        }

        cols.forEach((col, i) => {
          newRow[col] = vals[i]
        })

        const updated = [...cities, newRow]
        onUpdateCities(updated)

        setResult({
          type: 'INSERT',
          columns: ['city_id', 'city_name', 'state', 'city_type', 'avg_daily_expense'],
          rows: [
            {
              city_id: newRow.city_id,
              city_name: newRow.city_name,
              state: newRow.state,
              city_type: newRow.city_type,
              avg_daily_expense: newRow.avg_daily_expense,
            },
          ],
          count: 1,
          message: `INSERT executed: added '${newRow.city_name}' (ID ${newRow.city_id}) to catalog.`,
          error: null,
        })
      } else if (cmd === 'DELETE') {
        const m = sql.match(/^\s*DELETE\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+WHERE\s+(.*?))?\s*$/i)
        if (!m) throw new Error('Syntax: DELETE FROM cities WHERE cond')
        const [, targetTable, whereStr] = m
        const tableName = targetTable.toLowerCase()

        if (tableName === 'cities') {
          const remaining = cities.filter((c) => !evalWhere(c, whereStr))
          const deletedCount = cities.length - remaining.length
          onUpdateCities(remaining)

          setResult({
            type: 'DELETE',
            columns: ['city_id', 'city_name', 'state', 'avg_daily_expense'],
            rows: remaining.map((c) => ({
              city_id: c.city_id,
              city_name: c.city_name,
              state: c.state,
              avg_daily_expense: c.avg_daily_expense,
            })),
            count: deletedCount,
            message: `DELETE executed: removed ${deletedCount} city record(s).`,
            error: null,
          })
        } else if (tableName === 'trips') {
          const remaining = trips.filter((t) => !evalWhere(t, whereStr))
          const deletedCount = trips.length - remaining.length
          onUpdateTrips(remaining)

          setResult({
            type: 'DELETE',
            columns: ['trip_id', 'city_name', 'total_cost'],
            rows: remaining.map((t) => ({
              trip_id: t.trip_id,
              city_name: t.city_name,
              total_cost: t.total_cost,
            })),
            count: deletedCount,
            message: `DELETE executed: removed ${deletedCount} trip record(s).`,
            error: null,
          })
        } else if (tableName === 'expenses') {
          const remaining = expenses.filter((e) => !evalWhere(e, whereStr))
          const deletedCount = expenses.length - remaining.length
          onUpdateExpenses(remaining)

          setResult({
            type: 'DELETE',
            columns: ['expense_id', 'trip_id', 'category', 'amount'],
            rows: remaining.map((e) => ({
              expense_id: e.expense_id,
              trip_id: e.trip_id,
              category: e.category,
              amount: e.amount,
            })),
            count: deletedCount,
            message: `DELETE executed: removed ${deletedCount} expense record(s).`,
            error: null,
          })
        } else {
          throw new Error('In-memory DELETE is supported on "cities", "trips", and "expenses" tables.')
        }
      }
    } catch (err) {
      setResult({
        type: 'ERROR',
        columns: [],
        rows: [],
        count: 0,
        message: null,
        error: err.message,
      })
    }
  }

  const handleReset = () => {
    onUpdateCities(CITIES_CATALOG)
    setQuery('SELECT * FROM cities WHERE avg_daily_expense <= 1500 ORDER BY avg_daily_expense ASC;')
    setResult({
      type: 'SELECT',
      columns: ['city_id', 'city_name', 'state', 'city_type', 'avg_daily_expense'],
      rows: CITIES_CATALOG.slice(0, 5).map((c) => ({
        city_id: c.city_id,
        city_name: c.city_name,
        state: c.state,
        city_type: c.city_type,
        avg_daily_expense: c.avg_daily_expense,
      })),
      count: 5,
      message: 'Reset complete: Database reloaded with initial catalog.',
      error: null,
    })
  }

  return (
    <section className="section wrap" id="sql-console">
      <div className="section-head">
        <h2>Manual SQL Queries Console</h2>
        <p>
          Write and run SQL queries to query and modify the ITADMS database. Changes execute locally in-memory on your device without affecting the server.
        </p>
      </div>

      <div className="sql-console-wrap">
        <div className="sql-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.1rem' }}>⚡</span>
            <h3>ITADMS Relational Query Engine</h3>
          </div>
          <span className="sql-badge">LOCAL DEVICE SANDBOX</span>
        </div>

        <div className="sql-tables-hint">
          <span style={{ fontWeight: 600 }}>Tables available:</span>
          <button type="button" className="sql-tag-btn" onClick={() => setQuery('SELECT * FROM cities;')}>
            cities ({cities.length})
          </button>
          <button type="button" className="sql-tag-btn" onClick={() => setQuery('SELECT * FROM trips;')}>
            trips ({trips.length})
          </button>
          <button type="button" className="sql-tag-btn" onClick={() => setQuery('SELECT * FROM expenses;')}>
            expenses ({expenses.length})
          </button>
          <button type="button" className="sql-tag-btn" onClick={() => setQuery("SELECT * FROM transport_routes WHERE mode = 'Train';")}>
            transport_routes
          </button>
          <button type="button" className="sql-tag-btn" onClick={() => setQuery('SELECT * FROM hotels;')}>
            hotels
          </button>
        </div>

        <div className="sql-editor-area">
          <textarea
            className="sql-input-box"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Write SQL here, e.g. SELECT * FROM trips WHERE total_cost <= 25000;"
            rows={3}
            aria-label="SQL Query Input"
          />
        </div>

        <div className="sql-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <label htmlFor="sql-preset" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--muted)' }}>
              Preset Queries:
            </label>
            <select
              id="sql-preset"
              className="sql-select-preset"
              onChange={(e) => {
                if (e.target.value) setQuery(e.target.value)
              }}
              defaultValue=""
            >
              <option value="" disabled>
                -- Choose a sample query --
              </option>
              {PRESETS.map((p) => (
                <option key={p.label} value={p.sql}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sql-btn-group">
            <button type="button" className="btn-sql-reset" onClick={handleReset}>
              Reset Database
            </button>
            <button type="button" className="btn-sql-exec" onClick={handleRun}>
              Run Query ▶
            </button>
          </div>
        </div>

        <div className="sql-output">
          {result.error ? (
            <div className="sql-status-msg err">Error: {result.error}</div>
          ) : (
            <div className="sql-status-msg ok">{result.message}</div>
          )}

          {result.rows && result.rows.length > 0 && (
            <div className="sql-data-table-wrap">
              <table className="sql-table">
                <thead>
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, idx) => (
                    <tr key={idx}>
                      {result.columns.map((c) => (
                        <td key={c}>
                          {row[c] !== null && row[c] !== undefined ? String(row[c]) : 'NULL'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="sql-scope-info">
            🔒 Client-Side Relational Isolation: Modifications (UPDATE, INSERT, DELETE) affect this page's in-memory state on this browser only.
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- 3NF Database Schema Architecture Section ---------- */
function SchemaArchitecture() {
  const TABLES = [
    {
      name: 'CITIES',
      role: 'Master Entity',
      columns: [
        { name: 'city_id', key: 'PK' },
        { name: 'city_name' },
        { name: 'state' },
        { name: 'city_type' },
        { name: 'avg_daily_expense' },
      ],
    },
    {
      name: 'TRANSPORT_ROUTES',
      role: 'Transit Relation',
      columns: [
        { name: 'route_id', key: 'PK' },
        { name: 'source_city_id', key: 'FK' },
        { name: 'dest_city_id', key: 'FK' },
        { name: 'mode' },
        { name: 'fare' },
        { name: 'duration_min' },
      ],
    },
    {
      name: 'HOTELS',
      role: 'Accommodation',
      columns: [
        { name: 'hotel_id', key: 'PK' },
        { name: 'city_id', key: 'FK' },
        { name: 'hotel_name' },
        { name: 'price_per_night' },
        { name: 'dist_from_station_km' },
      ],
    },
    {
      name: 'TRIPS',
      role: 'Transaction Record',
      columns: [
        { name: 'trip_id', key: 'PK' },
        { name: 'user_id' },
        { name: 'dest_city_id', key: 'FK' },
        { name: 'start_date' },
        { name: 'num_people' },
        { name: 'total_cost' },
      ],
    },
    {
      name: 'EXPENSES',
      role: 'Audit Breakdown',
      columns: [
        { name: 'expense_id', key: 'PK' },
        { name: 'trip_id', key: 'FK' },
        { name: 'category' },
        { name: 'amount' },
        { name: 'currency' },
      ],
    },
  ]

  return (
    <section className="section wrap" id="schema">
      <div className="section-head">
        <h2>Database Schema Architecture</h2>
        <p>
          Designed in Third Normal Form (3NF) to eliminate transit redundancies, prevent pricing anomalies, and maintain transactional fidelity.
        </p>
      </div>

      <div className="schema-grid">
        {TABLES.map((t) => (
          <div key={t.name} className="schema-card">
            <div className="schema-card-head">
              <span className="schema-table-name">{t.name}</span>
              <div className="schema-table-role">{t.role}</div>
            </div>
            <ul className="schema-cols">
              {t.columns.map((col) => (
                <li key={col.name}>
                  <span>• {col.name}</span>
                  {col.key === 'PK' && <span className="schema-pk">(PK)</span>}
                  {col.key === 'FK' && <span className="schema-fk">(FK)</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

function How() {
  return (
    <section className="section wrap" id="how">
      <div className="section-head">
        <h2>How it works</h2>
        <p>Three straightforward steps to model, budget, and review travel expenses.</p>
      </div>
      <ol className="steps">
        {STEPS.map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          <strong>ITADMS</strong> • Integrated Travel & Accommodation Database Management System.
        </p>
        <p>Academic Project • Section E1 • JK Lakshmipat University.</p>
      </div>
    </footer>
  )
}

export default function App() {
  const [cities, setCities] = useState(CITIES_CATALOG)
  const [selectedCity, setSelectedCity] = useState(CITIES_CATALOG[0])
  const [justSelected, setJustSelected] = useState(false)
  const [savedToast, setSavedToast] = useState(null)
  const [isLoginOpen, setIsLoginOpen] = useState(false)

  // Google OAuth User state stored in localStorage
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem('itadms_auth_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // Local device storage for trips and expenses
  const [trips, setTrips] = useState(() => {
    try {
      const saved = localStorage.getItem('itadms_trips')
      return saved ? JSON.parse(saved) : INITIAL_TRIPS
    } catch {
      return INITIAL_TRIPS
    }
  })

  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem('itadms_expenses')
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES
    } catch {
      return INITIAL_EXPENSES
    }
  })

  // Synchronize trips and expenses with local storage
  useEffect(() => {
    try {
      localStorage.setItem('itadms_trips', JSON.stringify(trips))
    } catch {
      // safe fallback
    }
  }, [trips])

  useEffect(() => {
    try {
      localStorage.setItem('itadms_expenses', JSON.stringify(expenses))
    } catch {
      // safe fallback
    }
  }, [expenses])

  // Fetch from backend API if active, otherwise use catalog seamlessly
  useEffect(() => {
    let alive = true
    fetch(`${API}/api/cities`)
      .then((r) => {
        if (!r.ok) throw new Error('bad response')
        return r.json()
      })
      .then((data) => {
        if (alive && Array.isArray(data) && data.length > 0) {
          const merged = data.map((c) => {
            const found = CITIES_CATALOG.find((cat) => cat.city_name.toLowerCase() === (c.city_name || '').toLowerCase())
            return found ? { ...found, ...c } : { ...CITIES_CATALOG[0], ...c }
          })
          setCities(merged)
          setSelectedCity(merged[0])
        }
      })
      .catch(() => {
        // Safe offline fallback
      })

    return () => {
      alive = false
    }
  }, [])

  // When a destination is selected: update state, trigger flash animation, and smoothly scroll to calculator
  const handleSelectCity = (c) => {
    setSelectedCity(c)
    setJustSelected(true)
    setTimeout(() => setJustSelected(false), 2400)

    const el = document.getElementById('calculator') || document.getElementById('top')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Handle Google OAuth login
  const handleLogin = (user) => {
    setAuthUser(user)
    try {
      localStorage.setItem('itadms_auth_user', JSON.stringify(user))
    } catch {
      // fallback
    }
    setIsLoginOpen(false)
    setSavedToast(`Welcome, ${user.name}! Signed in with Google.`)
    setTimeout(() => setSavedToast(null), 4000)
  }

  const handleLogout = () => {
    setAuthUser(null)
    try {
      localStorage.removeItem('itadms_auth_user')
    } catch {
      // fallback
    }
  }

  // Save trip from calculator into Previous Trips
  const handleSaveTrip = (tripData) => {
    const newTripId = trips.length > 0 ? Math.max(...trips.map((t) => t.trip_id)) + 1 : 101

    const newTrip = {
      trip_id: newTripId,
      user_id: authUser ? authUser.email : 1,
      dest_city_id: tripData.dest_city_id,
      city_name: tripData.city_name,
      state: tripData.state,
      city_type: tripData.city_type,
      start_date: tripData.start_date,
      num_people: tripData.num_people,
      nights: tripData.nights,
      mode: tripData.mode,
      route_name: tripData.route_name,
      hotel_name: tripData.hotel_name,
      hotel_tier: tripData.hotel_tier,
      budget_limit: tripData.budget_limit,
      total_cost: tripData.total_cost,
    }

    let nextExpId = expenses.length > 0 ? Math.max(...expenses.map((e) => e.expense_id)) + 1 : 1001
    const newExpenses = (tripData.expensesBreakdown || []).map((b) => ({
      expense_id: nextExpId++,
      trip_id: newTripId,
      category: b.category,
      description: b.description,
      amount: b.amount,
      currency: 'INR',
    }))

    setTrips((prev) => [newTrip, ...prev])
    setExpenses((prev) => [...newExpenses, ...prev])

    setSavedToast(`Trip to ${tripData.city_name} (${rupee(tripData.total_cost)}) recorded in Previous Trips!`)
    setTimeout(() => setSavedToast(null), 5000)
  }

  const handleDeleteTrip = (tripId) => {
    setTrips((prev) => prev.filter((t) => t.trip_id !== tripId))
    setExpenses((prev) => prev.filter((e) => e.trip_id !== tripId))
  }

  const handleResetTrips = () => {
    setTrips(INITIAL_TRIPS)
    setExpenses(INITIAL_EXPENSES)
    localStorage.removeItem('itadms_trips')
    localStorage.removeItem('itadms_expenses')
  }

  return (
    <>
      <Header
        authUser={authUser}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
      />
      <main>
        <Hero
          cities={cities}
          selectedCity={selectedCity}
          onSelectCity={handleSelectCity}
          onSaveTrip={handleSaveTrip}
          justSelected={justSelected}
          savedToast={savedToast}
          authUser={authUser}
          onOpenLogin={() => setIsLoginOpen(true)}
        />
        <Destinations
          cities={cities}
          selectedCity={selectedCity}
          onSelectCity={handleSelectCity}
        />
        <PreviousTrips
          trips={trips}
          expenses={expenses}
          onDeleteTrip={handleDeleteTrip}
          onResetTrips={handleResetTrips}
          authUser={authUser}
          onOpenLogin={() => setIsLoginOpen(true)}
        />
        <SqlConsole
          cities={cities}
          trips={trips}
          expenses={expenses}
          onUpdateCities={setCities}
          onUpdateTrips={setTrips}
          onUpdateExpenses={setExpenses}
        />
        <SchemaArchitecture />
        <How />
      </main>
      <Footer />

      {/* Google OAuth Modal */}
      <GoogleOAuthModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLogin={handleLogin}
        currentUser={authUser}
        onLogout={handleLogout}
      />
    </>
  )
}
