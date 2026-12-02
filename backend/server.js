// ITADMS Backend - Express & MySQL Server
// Scaled & Optimized for 2,000 to 10,000+ Cities Dataset
const path = require('path');
const fs = require('fs');

// Look for .env file
const candidates = [
  path.join(__dirname, '.env'),
  path.join(process.cwd(), '.env'),
  path.join(__dirname, '..', '.env'),
];
const envFile = candidates.find((f) => fs.existsSync(f));
if (envFile) {
  require('dotenv').config({ path: envFile });
  console.log('Using settings from: ' + envFile);
}

const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const PORT = process.env.PORT || 5000;
const app = express();

app.use(cors());
app.use(express.json());

// High performance connection pool to MySQL itadms database
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'itadms',
  waitForConnections: true,
  connectionLimit: 25,
  queueLimit: 0,
  multipleStatements: true,
});

// Helper to get Primary Key of a table
async function getPrimaryKey(tableName) {
  const [keys] = await pool.query('SHOW KEYS FROM ?? WHERE Key_name = "PRIMARY"', [tableName]);
  return keys.length > 0 ? keys[0].Column_name : null;
}

// Ensure high performance indexes exist for 2k-10k scale
async function initIndexes() {
  const indexStatements = [
    'CREATE INDEX idx_city_name ON City(city_name)',
    'CREATE INDEX idx_city_state ON City(state)',
    'CREATE INDEX idx_city_type_expense ON City(city_type, avg_daily_expense)',
    'CREATE INDEX idx_hotel_city_price_rating ON Hotel(city_id, price_per_night, rating)',
    'CREATE INDEX idx_route_from_to ON Route(from_hub_id, to_hub_id, fare_per_person)',
    'CREATE INDEX idx_hub_city ON Transport_Hub(city_id, hub_type)',
    'CREATE INDEX idx_trip_cust ON Trip(customer_id, status, start_date)',
    'CREATE INDEX idx_attraction_city ON Attraction(city_id, entry_fee)'
  ];
  for (const sql of indexStatements) {
    try {
      await pool.query(sql);
    } catch (e) {
      // index already exists, ignore
    }
  }
}
initIndexes().catch(() => {});

// ---------------------------------------------------------------------
// 1. HEALTH & SYSTEM METRICS
// ---------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  try {
    const [[cityCount]] = await pool.query('SELECT COUNT(*) as count FROM City');
    const [tables] = await pool.query('SHOW TABLES');
    res.json({
      status: 'ok',
      database: process.env.DB_NAME || 'itadms',
      tableCount: tables.length,
      cityCount: cityCount.count,
      isScaled: cityCount.count >= 1000,
      connectedAt: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Real-time Dashboard Aggregations (Indexed for large-scale data)
app.get('/api/stats', async (req, res) => {
  try {
    const [[cityCount]] = await pool.query('SELECT COUNT(*) as count FROM City');
    const [[hotelCount]] = await pool.query('SELECT COUNT(*) as count FROM Hotel');
    const [[tripCount]] = await pool.query('SELECT COUNT(*) as count FROM Trip');
    const [[routeCount]] = await pool.query('SELECT COUNT(*) as count FROM Route');
    const [[customerCount]] = await pool.query('SELECT COUNT(*) as count FROM Customer');
    const [[spendTotal]] = await pool.query('SELECT COALESCE(SUM(budget), 0) as total FROM Trip');
    const [[confirmedTrips]] = await pool.query('SELECT COUNT(*) as count FROM Trip WHERE status = "Confirmed"');
    const [[avgDaily]] = await pool.query('SELECT ROUND(AVG(avg_daily_expense), 0) as avg FROM City');

    res.json({
      cities: cityCount.count,
      hotels: hotelCount.count,
      trips: tripCount.count,
      routes: routeCount.count,
      customers: customerCount.count,
      totalSpend: Number(spendTotal.total),
      confirmedTrips: confirmedTrips.count,
      avgDailyExpense: Number(avgDaily.avg || 0)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------
// 2. RAW SQL QUERY ENGINE (FOR SQL STUDIO / EDITOR)
// ---------------------------------------------------------------------
app.post('/api/query', async (req, res) => {
  const { sql } = req.body;
  if (!sql || typeof sql !== 'string' || !sql.trim()) {
    return res.status(400).json({ success: false, error: 'SQL query string is required' });
  }

  const trimmedSql = sql.trim();
  const startTime = Date.now();

  try {
    const [result, fields] = await pool.query(trimmedSql);
    const duration = Date.now() - startTime;

    if (Array.isArray(result)) {
      const isMulti = result.length > 0 && Array.isArray(result[0]);
      const fieldNames = fields && Array.isArray(fields) && !isMulti
        ? fields.map((f) => f.name)
        : (result.length > 0 && !isMulti ? Object.keys(result[0]) : []);

      return res.json({
        success: true,
        type: 'select',
        rows: isMulti ? result[0] : result,
        rowCount: isMulti ? result[0].length : result.length,
        fields: fieldNames,
        durationMs: duration,
        message: `Query completed in ${duration}ms (${result.length} rows returned)`
      });
    } else {
      return res.json({
        success: true,
        type: 'mutation',
        affectedRows: result.affectedRows,
        insertId: result.insertId,
        changedRows: result.changedRows,
        warningCount: result.warningStatus,
        durationMs: duration,
        message: `Execution successful in ${duration}ms · ${result.affectedRows} row(s) affected.`
      });
    }
  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message,
      sqlMessage: err.sqlMessage || err.message,
      code: err.code,
      errno: err.errno,
      durationMs: Date.now() - startTime
    });
  }
});

// ---------------------------------------------------------------------
// 3. TABLE BROWSER & GENERIC CRUD (SCALED FOR LARGE TABLES)
// ---------------------------------------------------------------------
app.get('/api/tables', async (req, res) => {
  try {
    const [tables] = await pool.query('SHOW TABLES');
    const tableList = [];
    for (const t of tables) {
      const name = Object.values(t)[0];
      const [[{ count }]] = await pool.query(`SELECT COUNT(*) as count FROM \`${name}\``);
      tableList.push({ name, count });
    }
    res.json(tableList);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Paginated view for table rows
app.get('/api/tables/:table', async (req, res) => {
  const { table } = req.params;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(500, Math.max(1, parseInt(req.query.limit || '100', 10)));
  const offset = (page - 1) * limit;

  try {
    const [columns] = await pool.query('DESCRIBE ??', [table]);
    const pk = columns.find((c) => c.Key === 'PRI')?.Field || columns[0]?.Field;
    const orderClause = pk ? `ORDER BY \`${pk}\` DESC` : '';

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM ??`, [table]);
    const [rows] = await pool.query(`SELECT * FROM ?? ${orderClause} LIMIT ? OFFSET ?`, [table, limit, offset]);

    res.json({
      table,
      columns,
      primaryKey: pk,
      rows,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a row to a table (INSERT)
app.post('/api/tables/:table', async (req, res) => {
  const { table } = req.params;
  const data = req.body;
  try {
    const [result] = await pool.query('INSERT INTO ?? SET ?', [table, data]);
    res.json({ success: true, insertId: result.insertId, affectedRows: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// Edit a row in a table (UPDATE)
app.put('/api/tables/:table/:id', async (req, res) => {
  const { table, id } = req.params;
  const data = req.body;
  try {
    const pk = await getPrimaryKey(table);
    if (!pk) return res.status(400).json({ error: 'No primary key found for table ' + table });

    const [result] = await pool.query('UPDATE ?? SET ? WHERE ?? = ?', [table, data, pk, id]);
    res.json({ success: true, affectedRows: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// Delete a row from a table (DELETE)
app.delete('/api/tables/:table/:id', async (req, res) => {
  const { table, id } = req.params;
  try {
    const pk = await getPrimaryKey(table);
    if (!pk) return res.status(400).json({ error: 'No primary key found for table ' + table });

    const [result] = await pool.query('DELETE FROM ?? WHERE ?? = ?', [table, pk, id]);
    res.json({ success: true, affectedRows: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// ---------------------------------------------------------------------
// 4. HIGH-PERFORMANCE REWRITTEN REPOSITORIES (SCALED FOR 2k-10k CITIES)
// ---------------------------------------------------------------------

// REWRITTEN CITIES QUERY:
// Supports full text search, state filtering, budget range, and high-speed pagination.
// Avoids Cartesian double left-join bottlenecks by using index-backed subqueries on the paged slice!
app.get('/api/cities', async (req, res) => {
  const search = req.query.search || req.query.q || '';
  const type = req.query.type || '';
  const state = req.query.state || '';
  const maxExpense = req.query.max_expense ? parseFloat(req.query.max_expense) : null;
  const isAll = req.query.all === 'true';

  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = isAll ? 10000 : Math.min(1000, Math.max(1, parseInt(req.query.limit || '48', 10)));
  const offset = (page - 1) * limit;

  try {
    const whereConditions = [];
    const params = [];

    if (search.trim()) {
      whereConditions.push('(c.city_name LIKE ? OR c.state LIKE ?)');
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }
    if (type.trim()) {
      whereConditions.push('c.city_type = ?');
      params.push(type.trim());
    }
    if (state.trim()) {
      whereConditions.push('c.state = ?');
      params.push(state.trim());
    }
    if (maxExpense && !isNaN(maxExpense)) {
      whereConditions.push('c.avg_daily_expense <= ?');
      params.push(maxExpense);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Fast total count using index
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM City c ${whereClause}`,
      params
    );

    // High performance query: only computes counts for the matching paged rows using indexed subqueries!
    const query = `
      SELECT c.city_id, c.city_name, c.state, c.city_type, c.avg_daily_expense,
             (SELECT COUNT(*) FROM Attraction a WHERE a.city_id = c.city_id) as attraction_count,
             (SELECT COUNT(*) FROM Hotel h WHERE h.city_id = c.city_id) as hotel_count
      FROM City c
      ${whereClause}
      ORDER BY c.city_name ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, limit, offset]);

    // Backward compatible: if plain request without pagination parameters, return array directly
    if (!req.query.page && !req.query.limit && !isAll) {
      return res.json(rows);
    }

    res.json({
      data: rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Single city details (Instant Indexed Lookups)
app.get('/api/cities/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid city id' });

    const [cityRows] = await pool.query(
      'SELECT city_id, city_name, state, city_type, avg_daily_expense FROM City WHERE city_id = ?',
      [id]
    );
    if (cityRows.length === 0) return res.status(404).json({ error: 'City not found' });

    const [attractions] = await pool.query(
      'SELECT attraction_id, attraction_name, category, entry_fee FROM Attraction WHERE city_id = ? ORDER BY entry_fee ASC, attraction_name ASC LIMIT 50',
      [id]
    );
    const [hotels] = await pool.query(
      'SELECT hotel_id, hotel_name, star_category, price_per_night, rating FROM Hotel WHERE city_id = ? ORDER BY rating DESC, price_per_night ASC LIMIT 50',
      [id]
    );
    const [hubs] = await pool.query(
      'SELECT hub_id, hub_name, hub_type FROM Transport_Hub WHERE city_id = ? ORDER BY hub_name ASC',
      [id]
    );

    res.json({ city: cityRows[0], attractions, hotels, hubs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REWRITTEN HOTELS QUERY:
// Supports city filtering, star ratings, price range, and pagination across 10,000+ hotels.
app.get('/api/hotels', async (req, res) => {
  const cityId = req.query.city_id ? parseInt(req.query.city_id, 10) : null;
  const search = req.query.search || req.query.q || '';
  const star = req.query.star ? parseInt(req.query.star, 10) : null;
  const maxPrice = req.query.max_price ? parseFloat(req.query.max_price) : null;

  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(250, Math.max(1, parseInt(req.query.limit || '60', 10)));
  const offset = (page - 1) * limit;

  try {
    const whereConditions = [];
    const params = [];

    if (cityId) {
      whereConditions.push('h.city_id = ?');
      params.push(cityId);
    }
    if (search.trim()) {
      whereConditions.push('(h.hotel_name LIKE ? OR c.city_name LIKE ?)');
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }
    if (star) {
      whereConditions.push('h.star_category = ?');
      params.push(star);
    }
    if (maxPrice && !isNaN(maxPrice)) {
      whereConditions.push('h.price_per_night <= ?');
      params.push(maxPrice);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT h.hotel_id, h.hotel_name, h.star_category, h.price_per_night, h.rating,
             c.city_id, c.city_name, c.state
      FROM Hotel h
      JOIN City c ON h.city_id = c.city_id
      ${whereClause}
      ORDER BY h.rating DESC, h.price_per_night ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, limit, offset]);

    if (!req.query.page && !req.query.limit) {
      return res.json(rows);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM Hotel h JOIN City c ON h.city_id = c.city_id ${whereClause}`,
      params
    );

    res.json({
      data: rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REWRITTEN ROUTES QUERY:
// High speed lookup between specific hubs/cities with pagination.
app.get('/api/routes', async (req, res) => {
  const fromCityId = req.query.from_city_id ? parseInt(req.query.from_city_id, 10) : null;
  const toCityId = req.query.to_city_id ? parseInt(req.query.to_city_id, 10) : null;
  const mode = req.query.mode || '';
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '60', 10)));
  const offset = (page - 1) * limit;

  try {
    const whereConditions = [];
    const params = [];

    if (fromCityId) {
      whereConditions.push('c1.city_id = ?');
      params.push(fromCityId);
    }
    if (toCityId) {
      whereConditions.push('c2.city_id = ?');
      params.push(toCityId);
    }
    if (mode.trim()) {
      whereConditions.push('r.transport_mode = ?');
      params.push(mode.trim());
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT r.route_id, r.transport_mode, r.fare_per_person, r.travel_time_min,
             h1.hub_name AS from_hub, c1.city_id as from_city_id, c1.city_name as from_city,
             h2.hub_name AS to_hub, c2.city_id as to_city_id, c2.city_name as to_city
      FROM Route r
      JOIN Transport_Hub h1 ON r.from_hub_id = h1.hub_id
      JOIN City c1 ON h1.city_id = c1.city_id
      JOIN Transport_Hub h2 ON r.to_hub_id = h2.hub_id
      JOIN City c2 ON h2.city_id = c2.city_id
      ${whereClause}
      ORDER BY r.fare_per_person ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(query, [...params, limit, offset]);

    if (!req.query.page && !req.query.limit) {
      return res.json(rows);
    }

    const [[{ total }]] = await pool.query(`
      SELECT COUNT(*) as total
      FROM Route r
      JOIN Transport_Hub h1 ON r.from_hub_id = h1.hub_id
      JOIN City c1 ON h1.city_id = c1.city_id
      JOIN Transport_Hub h2 ON r.to_hub_id = h2.hub_id
      JOIN City c2 ON h2.city_id = c2.city_id
      ${whereClause}
    `, params);

    res.json({
      data: rows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// REWRITTEN TRIPS QUERY:
// Fast join on Trip + Customer + City with pagination
app.get('/api/trips', async (req, res) => {
  const status = req.query.status || '';
  const customerId = req.query.customer_id ? parseInt(req.query.customer_id, 10) : null;
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '50', 10)));
  const offset = (page - 1) * limit;

  try {
    const whereConditions = [];
    const params = [];

    if (status.trim()) {
      whereConditions.push('t.status = ?');
      params.push(status.trim());
    }
    if (customerId) {
      whereConditions.push('t.customer_id = ?');
      params.push(customerId);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT t.trip_id, t.customer_id, t.dest_city_id, t.start_date, t.end_date,
             t.num_travellers, t.budget, t.status,
             c.customer_name, c.email,
             ci.city_name, ci.state, ci.city_type, ci.avg_daily_expense,
             DATEDIFF(t.end_date, t.start_date) as duration_nights
      FROM Trip t
      JOIN Customer c ON t.customer_id = c.customer_id
      JOIN City ci ON t.dest_city_id = ci.city_id
      ${whereClause}
      ORDER BY t.start_date DESC
      LIMIT ? OFFSET ?
    `;

    const [trips] = await pool.query(query, [...params, limit, offset]);

    if (!req.query.page && !req.query.limit) {
      return res.json(trips);
    }

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM Trip t ${whereClause}`, params);
    res.json({
      data: trips,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new trip
app.post('/api/trips', async (req, res) => {
  const { customer_id, dest_city_id, start_date, end_date, num_travellers, budget, status } = req.body;
  try {
    const cid = customer_id || 1;
    const trav = num_travellers || 2;
    const stat = status || 'Planned';
    const sDate = start_date || new Date().toISOString().split('T')[0];
    const eDate = end_date || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
    const bud = budget || 10000;

    const [result] = await pool.query(
      `INSERT INTO Trip (customer_id, dest_city_id, start_date, end_date, num_travellers, budget, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cid, dest_city_id, sDate, eDate, trav, bud, stat]
    );

    res.json({
      success: true,
      trip_id: result.insertId,
      message: `Trip #${result.insertId} successfully saved to MySQL database!`
    });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// Update trip
app.put('/api/trips/:id', async (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  try {
    const [result] = await pool.query('UPDATE Trip SET ? WHERE trip_id = ?', [updates, id]);
    res.json({ success: true, affectedRows: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// Delete trip
app.delete('/api/trips/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Trip_Stay WHERE trip_id = ?', [id]).catch(() => {});
    await pool.query('DELETE FROM Trip_Transport WHERE trip_id = ?', [id]).catch(() => {});
    await pool.query('DELETE FROM Trip_Expense WHERE trip_id = ?', [id]).catch(() => {});
    const [result] = await pool.query('DELETE FROM Trip WHERE trip_id = ?', [id]);
    res.json({ success: true, affectedRows: result.affectedRows });
  } catch (err) {
    res.status(400).json({ error: err.message, sqlMessage: err.sqlMessage });
  }
});

// REWRITTEN ESTIMATE QUERY:
// Direct indexed point queries for the pair of cities
app.get('/api/estimate', async (req, res) => {
  try {
    const from = parseInt(req.query.from, 10);
    const to = parseInt(req.query.to, 10);
    const travellers = parseInt(req.query.travellers, 10);
    const nights = parseInt(req.query.nights, 10);
    const hotelId = req.query.hotel ? parseInt(req.query.hotel, 10) : null;
    const routeId = req.query.route ? parseInt(req.query.route, 10) : null;

    const valid = [from, to, travellers, nights].every(Number.isInteger);
    if (!valid || from === to || travellers < 1 || travellers > 20 || nights < 1 || nights > 30) {
      return res.status(400).json({ error: 'Check from, to, travellers (1-20) and nights (1-30)' });
    }

    const [cities] = await pool.query(
      'SELECT city_id, city_name, avg_daily_expense FROM City WHERE city_id IN (?, ?)',
      [from, to]
    );
    const fromCity = cities.find((c) => c.city_id === from);
    const toCity = cities.find((c) => c.city_id === to);
    if (!fromCity || !toCity) return res.status(404).json({ error: 'City not found' });

    // Direct indexed route matching
    const [routeRows] = await pool.query(
      `SELECT Route.route_id, Route.transport_mode, Route.fare_per_person, Route.travel_time_min,
              FromHub.hub_name AS from_hub, ToHub.hub_name AS to_hub
       FROM Route
       JOIN Transport_Hub AS FromHub ON Route.from_hub_id = FromHub.hub_id
       JOIN Transport_Hub AS ToHub   ON Route.to_hub_id   = ToHub.hub_id
       WHERE FromHub.city_id = ? AND ToHub.city_id = ?
       ORDER BY Route.fare_per_person ASC
       LIMIT 10`,
      [from, to]
    );
    const routes = routeRows.map((r) => ({ ...r, fare_per_person: Number(r.fare_per_person) }));
    const route = routes.find((r) => r.route_id === routeId) || routes[0] || null;

    // Hotels in destination city
    let hotelRows;
    if (Number.isInteger(hotelId)) {
      [hotelRows] = await pool.query(
        'SELECT hotel_id, hotel_name, star_category, price_per_night, rating FROM Hotel WHERE hotel_id = ? AND city_id = ?',
        [hotelId, to]
      );
    } else {
      [hotelRows] = await pool.query(
        'SELECT hotel_id, hotel_name, star_category, price_per_night, rating FROM Hotel WHERE city_id = ? ORDER BY price_per_night ASC LIMIT 1',
        [to]
      );
    }
    const hotel = hotelRows[0]
      ? { ...hotelRows[0], price_per_night: Number(hotelRows[0].price_per_night) }
      : null;

    const days = nights + 1;
    const transport = route ? route.fare_per_person * 2 * travellers : 0;
    const hotelCost = hotel ? hotel.price_per_night * nights : 0;
    const daily = Number(toCity.avg_daily_expense) * days * travellers;
    const total = transport + hotelCost + daily;

    res.json({
      from: fromCity.city_name,
      to: toCity.city_name,
      travellers,
      nights,
      days,
      routes,
      route,
      hotel,
      transport,
      hotelCost,
      daily,
      total,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger large-scale re-seeding on demand (e.g. 2,000 to 10,000 cities)
app.post('/api/seed-large', async (req, res) => {
  const cityCount = parseInt(req.body.count || req.query.count || '2500', 10);
  try {
    process.env.CITY_COUNT = String(cityCount);
    const seedFn = require('./seed_large_dataset');
    await seedFn();
    res.json({ success: true, message: `Successfully generated and seeded ${cityCount} cities into MySQL!` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`ITADMS Server running on http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
});
