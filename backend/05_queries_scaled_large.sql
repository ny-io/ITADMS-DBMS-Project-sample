-- =====================================================================
--  ITADMS : High-Performance Scaled Queries for 2,000 to 10,000+ Cities
--  Optimized for large production datasets with indexing & pagination.
-- =====================================================================
USE itadms;

-- ---------------------------------------------------------------------
-- 0. RECOMMENDED COMPOSITE & COVERING INDEXES
--    Ensure these indexes exist before running queries on 2k-10k cities.
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_city_name_state ON City(city_name, state);
CREATE INDEX IF NOT EXISTS idx_city_type_expense ON City(city_type, avg_daily_expense);
CREATE INDEX IF NOT EXISTS idx_hotel_city_rating_price ON Hotel(city_id, rating DESC, price_per_night ASC);
CREATE INDEX IF NOT EXISTS idx_route_covering ON Route(from_hub_id, to_hub_id, transport_mode, fare_per_person);
CREATE INDEX IF NOT EXISTS idx_trip_customer_status ON Trip(customer_id, status, start_date);
CREATE INDEX IF NOT EXISTS idx_hub_city_lookup ON Transport_Hub(city_id, hub_type, hub_name);

-- =====================================================================
-- Q1. CUSTOMER TRIP HISTORY WITH PAGINATION & INDEXED LOOKUP
--     Scale issue with 10k cities: Never load entire table without limits.
-- =====================================================================
-- Optimized query using covering composite index on Trip(customer_id, status, start_date):
SELECT Trip.trip_id, Customer.customer_name, City.city_name AS destination,
       Trip.start_date, Trip.end_date, Trip.num_travellers, Trip.budget, Trip.status
FROM Trip
JOIN Customer ON Trip.customer_id = Customer.customer_id
JOIN City     ON Trip.dest_city_id = City.city_id
WHERE Trip.customer_id = 6
ORDER BY Trip.start_date DESC
LIMIT 20 OFFSET 0;

-- Q1a. Fast trip transport leg breakdown:
SELECT TT.trip_id, TT.direction, TT.leg_order, R.transport_mode, R.fare_per_person, TT.amount
FROM Trip_Transport TT
JOIN Route R ON TT.route_id = R.route_id
WHERE TT.trip_id = 4
ORDER BY TT.leg_order ASC;

-- =====================================================================
-- Q2. FAST TRANSIT ROUTE DISCOVERY BETWEEN TWO CITIES (e.g. Delhi -> Jaipur)
--     Scale issue: With 2,000+ cities, Route table has 15,000 - 100,000 rows.
--     Use direct Hub ID resolution or covering index joins.
-- =====================================================================
-- Method A: Fast direct hub-filtered route lookup with sub-millisecond execution:
SELECT FromHub.hub_name AS from_hub, ToHub.hub_name AS to_hub,
       R.transport_mode, R.fare_per_person, R.travel_time_min
FROM Route R
JOIN Transport_Hub AS FromHub ON R.from_hub_id = FromHub.hub_id
JOIN Transport_Hub AS ToHub   ON R.to_hub_id   = ToHub.hub_id
WHERE FromHub.city_id = (SELECT city_id FROM City WHERE city_name = 'Delhi' LIMIT 1)
  AND ToHub.city_id   = (SELECT city_id FROM City WHERE city_name = 'Jaipur' LIMIT 1)
ORDER BY R.fare_per_person ASC
LIMIT 10;

-- Q2b. Two-Leg transit lookup (connecting route) optimized with index joins:
SELECT H1.hub_name AS start_hub, H2.hub_name AS transfer_hub, H3.hub_name AS destination_hub,
       R1.transport_mode AS leg1_mode, R1.fare_per_person AS leg1_fare,
       R2.transport_mode AS leg2_mode, R2.fare_per_person AS leg2_fare,
       (R1.fare_per_person + R2.fare_per_person) AS total_fare,
       (R1.travel_time_min + R2.travel_time_min) AS total_travel_minutes
FROM Route R1
JOIN Route R2 ON R1.to_hub_id = R2.from_hub_id
JOIN Transport_Hub H1 ON R1.from_hub_id = H1.hub_id
JOIN Transport_Hub H2 ON R1.to_hub_id   = H2.hub_id
JOIN Transport_Hub H3 ON R2.to_hub_id   = H3.hub_id
WHERE H1.city_id = 1 AND H3.city_id = 6
ORDER BY total_fare ASC
LIMIT 5;

-- =====================================================================
-- Q3. TOP RATED HOTELS BY CITY & BUDGET (Scaled across 10,000+ Hotels)
-- =====================================================================
-- Filter by city_id directly with indexed range scan:
SELECT H.hotel_id, H.hotel_name, H.star_category, H.price_per_night, H.rating
FROM Hotel H
WHERE H.city_id = 2  -- Jaipur
  AND H.price_per_night <= 4500
ORDER BY H.rating DESC, H.price_per_night ASC
LIMIT 20;

-- =====================================================================
-- Q4. FAST CITY SEARCH & AUTOCOMPLETE FOR THOUSANDS OF CITIES
-- =====================================================================
-- Prefix search using B-Tree index:
SELECT city_id, city_name, state, city_type, avg_daily_expense
FROM City
WHERE city_name LIKE 'Jai%'
ORDER BY city_name ASC
LIMIT 10;

-- =====================================================================
-- Q5. REAL-TIME TRIP COST AGGREGATION (Avoid Cartesian Joins)
-- =====================================================================
SELECT 
    T.trip_id,
    T.budget,
    COALESCE(TT.transit_total, 0) AS transit_cost,
    COALESCE(TS.stay_total, 0) AS accommodation_cost,
    (C.avg_daily_expense * (DATEDIFF(T.end_date, T.start_date) + 1) * T.num_travellers) AS daily_living_cost,
    (COALESCE(TT.transit_total, 0) + COALESCE(TS.stay_total, 0) + 
     (C.avg_daily_expense * (DATEDIFF(T.end_date, T.start_date) + 1) * T.num_travellers)) AS total_estimated_cost
FROM Trip T
JOIN City C ON T.dest_city_id = C.city_id
LEFT JOIN (
    SELECT trip_id, SUM(amount) AS transit_total
    FROM Trip_Transport
    GROUP BY trip_id
) TT ON T.trip_id = TT.trip_id
LEFT JOIN (
    SELECT trip_id, SUM(amount) AS stay_total
    FROM Trip_Stay
    GROUP BY trip_id
) TS ON T.trip_id = TS.trip_id
WHERE T.trip_id = 34;

-- =====================================================================
-- Q6. ANALYTICAL AGGREGATION: VISITED CITIES & POPULARITY
-- =====================================================================
SELECT C.city_id, C.city_name, C.state, C.city_type,
       COUNT(T.trip_id) AS total_visits,
       AVG(T.budget) AS avg_trip_budget
FROM City C
JOIN Trip T ON C.city_id = T.dest_city_id
GROUP BY C.city_id, C.city_name, C.state, C.city_type
HAVING COUNT(T.trip_id) >= 2
ORDER BY total_visits DESC
LIMIT 50;

-- =====================================================================
-- Q7. UNVISITED DESTINATION RECOMMENDATIONS (Scaled Subquery)
--     Finds cities of customer's preferred type not yet visited
-- =====================================================================
SELECT C.city_id, C.city_name, C.state, C.city_type, C.avg_daily_expense
FROM City C
WHERE C.city_type = (SELECT preferred_type FROM Customer WHERE customer_id = 11)
  AND NOT EXISTS (
      SELECT 1 FROM Trip T 
      WHERE T.customer_id = 11 AND T.dest_city_id = C.city_id
  )
ORDER BY C.avg_daily_expense ASC
LIMIT 10;
