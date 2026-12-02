// ITADMS - High Performance Large-Scale Dataset Generator
// Generates 2,000 to 10,000 realistic Indian cities with hubs, attractions, hotels, routes, and trips.
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const TARGET_CITY_COUNT = parseInt(process.env.CITY_COUNT || '2500', 10);

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Puducherry', 'Chandigarh', 'Goa'
];

const CITY_TYPES = ['Hill', 'Beach', 'Heritage', 'Adventure', 'Religious', 'City'];

const PREFIXES = [
  'New', 'North', 'South', 'East', 'West', 'Upper', 'Lower', 'Greater', 'Old',
  'Sri', 'Shri', 'Maha', 'Chhota', 'Bada', 'Kala', 'Neel', 'Dev', 'Ram', 'Shiv',
  'Ganga', 'Yamuna', 'Krishna', 'Kaveri', 'Narmada', 'Godavari', 'Saraswati',
  'Surya', 'Chandra', 'Tara', 'Shanti', 'Anand', 'Vijay', 'Raj', 'Rani', 'Sunder',
  'Green', 'Golden', 'Silver', 'Pearl', 'Lake', 'Valley', 'Hill', 'River', 'Fort'
];

const BASE_NAMES = [
  'Nagar', 'Pur', 'Pura', 'Ganj', 'Garh', 'Kot', 'Pattanam', 'Patnam', 'Abad', 'Bad',
  'Kheda', 'Gaon', 'Gram', 'Durg', 'Vihar', 'Kunj', 'Dham', 'Ghat', 'Kund', 'Sar',
  'Bari', 'Tal', 'Pattan', 'Wada', 'Peth', 'Halli', 'Kote', 'Palli', 'Cheri', 'Kulam',
  'Mangalam', 'Kudi', 'Vadi', 'Dera', 'Chowk', 'Bagh', 'Van', 'Giri', 'Shila', 'Teerth'
];

const ROOTS = [
  'Jaipur', 'Udaipur', 'Jodhpur', 'Bikaner', 'Ajmer', 'Kota', 'Alwar', 'Bharatpur',
  'Agra', 'Varanasi', 'Lucknow', 'Kanpur', 'Prayagraj', 'Ayodhya', 'Mathura', 'Meerut',
  'Shimla', 'Manali', 'Dharamshala', 'Kullu', 'Solan', 'Mandi', 'Chamba', 'Dalhousie',
  'Dehradun', 'Mussoorie', 'Rishikesh', 'Haridwar', 'Nainital', 'Almora', 'Ranikhet',
  'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Thane',
  'Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Udupi', 'Hampi', 'Coorg',
  'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Kanyakumari', 'Ooty',
  'Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Munnar', 'Alappuzha', 'Wayanad', 'Varkala',
  'Hyderabad', 'Warangal', 'Nizamabad', 'Khammam', 'Karimnagar', 'Vijayawada', 'Visakhapatnam',
  'Kolkata', 'Darjeeling', 'Siliguri', 'Durgapur', 'Asansol', 'Kalimpong', 'Shantiniketan',
  'Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain', 'Khajuraho', 'Pachmarhi', 'Orchha',
  'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Bhuj', 'Dwarka', 'Somnath',
  'Panaji', 'Margao', 'Vasco', 'Mapusa', 'Ponda', 'Calangute', 'Candolim', 'Palolem',
  'Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'Bathinda', 'Chandigarh', 'Mohali',
  'Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Nalanda', 'Bodh Gaya', 'Ranchi', 'Jamshedpur',
  'Bhubaneswar', 'Puri', 'Cuttack', 'Rourkela', 'Konark', 'Guwahati', 'Shillong', 'Gangtok'
];

function generateCityName(index) {
  if (index < ROOTS.length) return ROOTS[index];
  const p = PREFIXES[index % PREFIXES.length];
  const r = ROOTS[(index * 7) % ROOTS.length];
  const b = BASE_NAMES[(index * 13) % BASE_NAMES.length];
  const mode = index % 4;
  if (mode === 0) return `${p} ${r}`;
  if (mode === 1) return `${r} ${b}`;
  if (mode === 2) return `${p} ${b}`;
  return `${r}-${(index % 99) + 1}`;
}

async function seed() {
  console.log(`Starting large-scale database seeding for ${TARGET_CITY_COUNT} cities...`);
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'itadms',
    multipleStatements: true,
  });

  const startTime = Date.now();

  try {
    console.log('Disabling foreign key checks and clearing old data...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE Trip_Expense');
    await conn.query('TRUNCATE TABLE Trip_Stay');
    await conn.query('TRUNCATE TABLE Trip_Transport');
    await conn.query('TRUNCATE TABLE Trip');
    await conn.query('TRUNCATE TABLE Hotel_Hub_Distance');
    await conn.query('TRUNCATE TABLE Hotel');
    await conn.query('TRUNCATE TABLE Route');
    await conn.query('TRUNCATE TABLE Transport_Hub');
    await conn.query('TRUNCATE TABLE Attraction');
    await conn.query('TRUNCATE TABLE Customer');
    await conn.query('TRUNCATE TABLE City');

    // 1. GENERATE CITIES
    console.log(`Generating ${TARGET_CITY_COUNT} cities...`);
    const cityValues = [];
    const usedNames = new Set();

    for (let i = 1; i <= TARGET_CITY_COUNT; i++) {
      let name = generateCityName(i - 1);
      const state = STATES[(i * 3) % STATES.length];
      let uniqueKey = `${name}|${state}`;
      let suffix = 2;
      while (usedNames.has(uniqueKey)) {
        name = `${generateCityName(i - 1)} ${suffix}`;
        uniqueKey = `${name}|${state}`;
        suffix++;
      }
      usedNames.add(uniqueKey);

      let type = CITY_TYPES[i % CITY_TYPES.length];
      if (state === 'Goa' && i % 2 === 0) type = 'Beach';
      if ((state.includes('Himachal') || state.includes('Uttarakhand') || state === 'Sikkim') && i % 2 === 0) type = 'Hill';
      if ((name.includes('Puri') || name.includes('Varanasi') || name.includes('Ayodhya') || name.includes('Mathura')) || i % 7 === 0) type = 'Religious';

      const avgDaily = 800 + ((i * 37) % 2200); // 800 to 3000
      cityValues.push([i, name, state, type, avgDaily]);
    }

    // Insert cities in chunks
    const chunkSize = 1000;
    for (let i = 0; i < cityValues.length; i += chunkSize) {
      const chunk = cityValues.slice(i, i + chunkSize);
      await conn.query('INSERT INTO City (city_id, city_name, state, city_type, avg_daily_expense) VALUES ?', [chunk]);
    }
    console.log(`✓ Inserted ${cityValues.length} cities.`);

    // 2. GENERATE TRANSPORT HUBS (2 per city: e.g. Railway & Bus / Airport)
    console.log('Generating transport hubs...');
    const hubValues = [];
    let hubId = 1;
    for (let i = 1; i <= TARGET_CITY_COUNT; i++) {
      const cityName = cityValues[i - 1][1];
      // Bus hub
      hubValues.push([hubId++, i, `${cityName} Central Bus Stand`, 'Bus']);
      // Railway or Airport
      if (i % 3 === 0) {
        hubValues.push([hubId++, i, `${cityName} Airport`, 'Airport']);
      } else {
        hubValues.push([hubId++, i, `${cityName} Junction Railway Station`, 'Railway']);
      }
    }
    for (let i = 0; i < hubValues.length; i += chunkSize) {
      await conn.query('INSERT INTO Transport_Hub (hub_id, city_id, hub_name, hub_type) VALUES ?', [hubValues.slice(i, i + chunkSize)]);
    }
    console.log(`✓ Inserted ${hubValues.length} transport hubs.`);

    // 3. GENERATE ATTRACTIONS (2-3 per city)
    console.log('Generating attractions...');
    const attractionValues = [];
    const ATTR_NAMES = [
      'Fort & Heritage Museum', 'Waterfall & Nature Trail', 'Ancient Temple Complex',
      'Lake Promenade & Boating', 'Viewpoint Peak', 'Botanical Gardens', 'Royal Palace',
      'Sunset Point', 'Wildlife Sanctuary Gateway', 'Historic Bazaar', 'Ropeway & Hill Top'
    ];
    let attrId = 1;
    for (let i = 1; i <= TARGET_CITY_COUNT; i++) {
      const cityType = cityValues[i - 1][3];
      const cityName = cityValues[i - 1][1];
      const count = 2 + (i % 2);
      for (let j = 0; j < count; j++) {
        const aName = `${cityName} ${ATTR_NAMES[(i + j * 3) % ATTR_NAMES.length]}`;
        const fee = (j === 0 ? 0 : 20 + ((i * 15) % 450));
        attractionValues.push([attrId++, i, aName, cityType, fee]);
      }
    }
    for (let i = 0; i < attractionValues.length; i += chunkSize) {
      await conn.query('INSERT INTO Attraction (attraction_id, city_id, attraction_name, category, entry_fee) VALUES ?', [attractionValues.slice(i, i + chunkSize)]);
    }
    console.log(`✓ Inserted ${attractionValues.length} attractions.`);

    // 4. GENERATE HOTELS (3-5 per city: Budget, Standard, Luxury)
    console.log('Generating hotels...');
    const hotelValues = [];
    const HOTEL_BRANDS = [
      'Inn & Suites', 'Heritage Haveli', 'Palace Resort', 'Grand Hotel', 'Residency',
      'Pine Retreat', 'Riverview Resort', 'Hillside Cottage', 'Comfort Stay', 'Royal Court'
    ];
    let hotelId = 1;
    for (let i = 1; i <= TARGET_CITY_COUNT; i++) {
      const cityName = cityValues[i - 1][1];
      // Budget
      hotelValues.push([
        hotelId++, i, `${cityName} Budget ${HOTEL_BRANDS[i % HOTEL_BRANDS.length]}`,
        2, 900 + ((i * 30) % 900), 3.7 + ((i % 10) / 20)
      ]);
      // Standard
      hotelValues.push([
        hotelId++, i, `${cityName} Classic ${HOTEL_BRANDS[(i + 1) % HOTEL_BRANDS.length]}`,
        3, 2200 + ((i * 50) % 1800), 4.2 + ((i % 12) / 25)
      ]);
      // Luxury
      hotelValues.push([
        hotelId++, i, `${cityName} Royal ${HOTEL_BRANDS[(i + 2) % HOTEL_BRANDS.length]}`,
        5, 5500 + ((i * 100) % 6500), 4.6 + ((i % 8) / 25)
      ]);
    }
    for (let i = 0; i < hotelValues.length; i += chunkSize) {
      await conn.query('INSERT INTO Hotel (hotel_id, city_id, hotel_name, star_category, price_per_night, rating) VALUES ?', [hotelValues.slice(i, i + chunkSize)]);
    }
    console.log(`✓ Inserted ${hotelValues.length} hotels.`);

    // 5. GENERATE ROUTES (Connected network between nearby hubs)
    console.log('Generating transit routes...');
    const routeValues = [];
    const usedRouteKeys = new Set();
    let routeId = 1;
    // Hub mapping: city i has hubs: (i-1)*2 + 1, (i-1)*2 + 2
    for (let i = 1; i <= TARGET_CITY_COUNT; i++) {
      const fromHub1 = (i - 1) * 2 + 1; // Bus
      const fromHub2 = (i - 1) * 2 + 2; // Rail/Air

      // Connect to next 3 cities and hub 1 (Delhi)
      const targets = [
        (i % TARGET_CITY_COUNT) + 1,
        ((i + 1) % TARGET_CITY_COUNT) + 1,
        1 // Delhi
      ];

      for (const targetCity of targets) {
        if (targetCity === i) continue;
        const toHub1 = (targetCity - 1) * 2 + 1;
        const toHub2 = (targetCity - 1) * 2 + 2;

        // Bus Route
        const busKey = `${fromHub1}-${toHub1}-Bus`;
        if (!usedRouteKeys.has(busKey) && fromHub1 !== toHub1) {
          usedRouteKeys.add(busKey);
          routeValues.push([
            routeId++, fromHub1, toHub1, 'Bus',
            350 + ((i * 20 + targetCity * 15) % 1200),
            180 + ((i * 25 + targetCity * 10) % 600)
          ]);
        }

        // Train or Flight
        const mode = (i % 5 === 0 || targetCity % 5 === 0) ? 'Flight' : 'Train';
        const fare = mode === 'Flight' ? 2800 + ((i * 60) % 4000) : 650 + ((i * 35) % 1500);
        const time = mode === 'Flight' ? 70 + ((i * 5) % 60) : 240 + ((i * 30) % 700);

        const otherKey = `${fromHub2}-${toHub2}-${mode}`;
        if (!usedRouteKeys.has(otherKey) && fromHub2 !== toHub2) {
          usedRouteKeys.add(otherKey);
          routeValues.push([routeId++, fromHub2, toHub2, mode, fare, time]);
        }
      }
    }
    for (let i = 0; i < routeValues.length; i += chunkSize) {
      await conn.query('INSERT IGNORE INTO Route (route_id, from_hub_id, to_hub_id, transport_mode, fare_per_person, travel_time_min) VALUES ?', [routeValues.slice(i, i + chunkSize)]);
    }
    console.log(`✓ Inserted ${routeValues.length} transit routes.`);

    // 6. GENERATE CUSTOMERS (100 customers)
    console.log('Generating customers...');
    const customerValues = [];
    const FIRST_NAMES = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan', 'Diya', 'Saanvi', 'Ananya', 'Aadhya', 'Pari', 'Chiara', 'Myra', 'Anvi', 'Prisha', 'Ira'];
    const LAST_NAMES = ['Sharma', 'Verma', 'Gupta', 'Mehta', 'Singh', 'Reddy', 'Patel', 'Nair', 'Iyer', 'Kumar', 'Choudhary', 'Joshi', 'Bansal', 'Tiwari', 'Kaur', 'Rathore', 'Kapoor', 'Malhotra', 'Khanna', 'Mishra'];

    for (let i = 1; i <= 100; i++) {
      const fn = FIRST_NAMES[(i - 1) % FIRST_NAMES.length];
      const ln = LAST_NAMES[Math.floor((i - 1) / FIRST_NAMES.length) % LAST_NAMES.length];
      const name = `${fn} ${ln}`;
      const email = `traveler.${i}@example.com`;
      const phone = `98${String(10000000 + i).slice(0, 8)}`;
      const homeCityId = (i % TARGET_CITY_COUNT) + 1;
      const pref = CITY_TYPES[i % CITY_TYPES.length];
      customerValues.push([i, name, email, phone, homeCityId, pref]);
    }
    await conn.query('INSERT INTO Customer (customer_id, customer_name, email, phone, home_city_id, preferred_type) VALUES ?', [customerValues]);
    console.log(`✓ Inserted ${customerValues.length} customers.`);

    // 7. GENERATE SAMPLE TRIPS (200 trips)
    console.log('Generating sample trips...');
    const tripValues = [];
    const STATUSES = ['Planned', 'Confirmed', 'Completed'];
    for (let i = 1; i <= 200; i++) {
      const custId = (i % 100) + 1;
      const destCityId = ((i * 17) % TARGET_CITY_COUNT) + 1;
      const startMonth = 1 + (i % 12);
      const startDay = 1 + (i % 25);
      const sDate = `2026-${String(startMonth).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
      const eDate = `2026-${String(startMonth).padStart(2, '0')}-${String(Math.min(28, startDay + 3)).padStart(2, '0')}`;
      const trav = 1 + (i % 4);
      const bud = 8000 + ((i * 450) % 45000);
      const stat = STATUSES[i % STATUSES.length];
      tripValues.push([i, custId, destCityId, sDate, eDate, trav, bud, stat]);
    }
    await conn.query('INSERT INTO Trip (trip_id, customer_id, dest_city_id, start_date, end_date, num_travellers, budget, status) VALUES ?', [tripValues]);
    console.log(`✓ Inserted ${tripValues.length} trips.`);

    // 8. ADD PERFORMANCE INDEXES
    console.log('Ensuring high-speed indexes exist...');
    const indexQueries = [
      'CREATE INDEX idx_city_search ON City(city_name, state)',
      'CREATE INDEX idx_city_type_exp ON City(city_type, avg_daily_expense)',
      'CREATE INDEX idx_hotel_city_price ON Hotel(city_id, price_per_night, rating)',
      'CREATE INDEX idx_route_search ON Route(from_hub_id, to_hub_id, fare_per_person)',
      'CREATE INDEX idx_trip_lookup ON Trip(customer_id, status, start_date)',
      'CREATE INDEX idx_hub_city_type ON Transport_Hub(city_id, hub_type)'
    ];

    for (const q of indexQueries) {
      try {
        await conn.query(q);
      } catch (idxErr) {
        // index may already exist
      }
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n🎉 SEEDING COMPLETED IN ${elapsed}s!`);
    console.log(`Total cities: ${TARGET_CITY_COUNT}`);
    console.log(`Total hotels: ${hotelValues.length}`);
    console.log(`Total routes: ${routeValues.length}`);
    console.log(`Total attractions: ${attractionValues.length}`);
  } catch (err) {
    console.error('Seeding error:', err);
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  seed();
}

module.exports = seed;
