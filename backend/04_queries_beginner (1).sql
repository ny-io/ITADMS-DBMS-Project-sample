-- =====================================================================
--  ITADMS : Queries written in a simple, beginner style
--  Only basic SELECT, JOIN, WHERE, ORDER BY, GROUP BY, HAVING and
--  simple subqueries. No views, procedures or advanced functions.
--  To try other data, just change the numbers / names in the WHERE part.
--  (Run files 01 and 02 first: they create the tables and the data.)
-- =====================================================================
USE itadms;

-- =====================================================================
-- Q1. TRIP HISTORY of one customer (customer 6 = Sneha Iyer)
-- =====================================================================
SELECT Trip.trip_id, Customer.customer_name, City.city_name AS destination,
       Trip.start_date, Trip.end_date, Trip.num_travellers, Trip.budget, Trip.status
FROM Trip
JOIN Customer ON Trip.customer_id = Customer.customer_id
JOIN City     ON Trip.dest_city_id = City.city_id
WHERE Trip.customer_id = 6
ORDER BY Trip.start_date DESC;

-- Q1a. Transport used in the trips of customer 6 (one row per route)
SELECT Trip.trip_id, Trip_Transport.direction, Trip_Transport.leg_order,
       Route.transport_mode, Route.fare_per_person, Trip_Transport.amount
FROM Trip
JOIN Trip_Transport ON Trip.trip_id = Trip_Transport.trip_id
JOIN Route          ON Trip_Transport.route_id = Route.route_id
WHERE Trip.customer_id = 6
ORDER BY Trip.trip_id, Trip_Transport.direction DESC, Trip_Transport.leg_order;

-- Q1b. Hotels where customer 6 stayed
SELECT Trip.trip_id, Hotel.hotel_name, Trip_Stay.nights, Trip_Stay.amount
FROM Trip
JOIN Trip_Stay ON Trip.trip_id = Trip_Stay.trip_id
JOIN Hotel     ON Trip_Stay.hotel_id = Hotel.hotel_id
WHERE Trip.customer_id = 6;

-- Q1c. Other expenses (food, shopping, ...) of trip 4
SELECT category, amount, description
FROM Trip_Expense
WHERE trip_id = 4;

-- Q1d. Money spent on trip 4, one small query for each part. Add the 3 answers.
SELECT SUM(amount) AS transport_total FROM Trip_Transport WHERE trip_id = 4;
SELECT SUM(amount) AS hotel_total     FROM Trip_Stay      WHERE trip_id = 4;
SELECT SUM(amount) AS expense_total   FROM Trip_Expense   WHERE trip_id = 4;

-- =====================================================================
-- Q2. TRANSPORT OPTIONS between two cities (Delhi -> Jaipur)
-- =====================================================================
SELECT FromHub.hub_name AS from_hub, ToHub.hub_name AS to_hub,
       Route.transport_mode, Route.fare_per_person, Route.travel_time_min
FROM Route
JOIN Transport_Hub AS FromHub ON Route.from_hub_id = FromHub.hub_id
JOIN Transport_Hub AS ToHub   ON Route.to_hub_id   = ToHub.hub_id
JOIN City AS FromCity         ON FromHub.city_id   = FromCity.city_id
JOIN City AS ToCity           ON ToHub.city_id     = ToCity.city_id
WHERE FromCity.city_name = 'Delhi' AND ToCity.city_name = 'Jaipur'
ORDER BY Route.fare_per_person;

-- Q2a. Direct routes Delhi -> Mussoorie
SELECT FromHub.hub_name AS from_hub, ToHub.hub_name AS to_hub,
       Route.transport_mode, Route.fare_per_person, Route.travel_time_min
FROM Route
JOIN Transport_Hub AS FromHub ON Route.from_hub_id = FromHub.hub_id
JOIN Transport_Hub AS ToHub   ON Route.to_hub_id   = ToHub.hub_id
JOIN City AS FromCity         ON FromHub.city_id   = FromCity.city_id
JOIN City AS ToCity           ON ToHub.city_id     = ToCity.city_id
WHERE FromCity.city_name = 'Delhi' AND ToCity.city_name = 'Mussoorie';

-- Q2b. Mussoorie has no railway station, so look for TWO routes joined together:
--      route 1 ends at the hub where route 2 starts (Delhi -> Dehradun -> Mussoorie)
SELECT H1.hub_name AS start_hub, H2.hub_name AS change_here, H3.hub_name AS end_hub,
       R1.transport_mode AS first_mode,  R1.fare_per_person AS first_fare,
       R2.transport_mode AS second_mode, R2.fare_per_person AS second_fare,
       R1.fare_per_person + R2.fare_per_person AS total_fare
FROM Route AS R1
JOIN Route AS R2         ON R1.to_hub_id = R2.from_hub_id
JOIN Transport_Hub AS H1 ON R1.from_hub_id = H1.hub_id
JOIN Transport_Hub AS H2 ON R1.to_hub_id   = H2.hub_id
JOIN Transport_Hub AS H3 ON R2.to_hub_id   = H3.hub_id
JOIN City AS C1 ON H1.city_id = C1.city_id
JOIN City AS C3 ON H3.city_id = C3.city_id
WHERE C1.city_name = 'Delhi' AND C3.city_name = 'Mussoorie';

-- =====================================================================
-- Q3. HOTELS NEAREST TO THE HUB WHERE THE CUSTOMER ARRIVES
-- =====================================================================
-- Q3a. Mussoorie hotels, nearest to Dehradun Railway Station first
SELECT Hotel.hotel_name, Hotel.star_category, Hotel.rating, Hotel.price_per_night,
       Hotel_Hub_Distance.distance_km
FROM Hotel
JOIN City               ON Hotel.city_id = City.city_id
JOIN Hotel_Hub_Distance ON Hotel.hotel_id = Hotel_Hub_Distance.hotel_id
JOIN Transport_Hub      ON Hotel_Hub_Distance.hub_id = Transport_Hub.hub_id
WHERE City.city_name = 'Mussoorie'
  AND Transport_Hub.hub_name = 'Dehradun Railway Station'
ORDER BY Hotel_Hub_Distance.distance_km;

-- Q3b. Same hotels, but measured from Mussoorie Bus Stand
SELECT Hotel.hotel_name, Hotel.star_category, Hotel.rating, Hotel.price_per_night,
       Hotel_Hub_Distance.distance_km
FROM Hotel
JOIN City               ON Hotel.city_id = City.city_id
JOIN Hotel_Hub_Distance ON Hotel.hotel_id = Hotel_Hub_Distance.hotel_id
JOIN Transport_Hub      ON Hotel_Hub_Distance.hub_id = Transport_Hub.hub_id
WHERE City.city_name = 'Mussoorie'
  AND Transport_Hub.hub_name = 'Mussoorie Bus Stand'
ORDER BY Hotel_Hub_Distance.distance_km;

-- =====================================================================
-- Q4. HOTELS THAT FIT THE BUDGET
--     Budget 15000, 2 travellers, Delhi -> Mussoorie by bus (Rs. 700 one way),
--     2 nights.   Transport both ways = 700 x 2 x 2 = 2800
--     Money left for hotel = 15000 - 2800 = 12200
-- =====================================================================
SELECT Hotel.hotel_name, Hotel.star_category, Hotel.rating, Hotel.price_per_night,
       Hotel.price_per_night * 2 AS stay_cost_2_nights
FROM Hotel
JOIN City ON Hotel.city_id = City.city_id
WHERE City.city_name = 'Mussoorie'
  AND Hotel.price_per_night * 2 <= 15000 - 2800
ORDER BY Hotel.rating DESC;

-- Q4b. Same search with a very small budget (5000): no row comes back
SELECT Hotel.hotel_name, Hotel.price_per_night
FROM Hotel
JOIN City ON Hotel.city_id = City.city_id
WHERE City.city_name = 'Mussoorie'
  AND Hotel.price_per_night * 2 <= 5000 - 2800;

-- =====================================================================
-- Q5. ESTIMATED COST OF TRIP 34 (done in 3 small steps, then add them)
--     Estimated cost = transport + hotel + daily expenses
-- =====================================================================
-- Step 1: transport = (all onward + return fares) x number of travellers
SELECT SUM(Route.fare_per_person) * Trip.num_travellers AS transport_cost
FROM Trip
JOIN Trip_Transport ON Trip.trip_id = Trip_Transport.trip_id
JOIN Route          ON Trip_Transport.route_id = Route.route_id
WHERE Trip.trip_id = 34;

-- Step 2: hotel = price per night x nights
SELECT Hotel.hotel_name, Hotel.price_per_night * Trip_Stay.nights AS hotel_cost
FROM Trip_Stay
JOIN Hotel ON Trip_Stay.hotel_id = Hotel.hotel_id
WHERE Trip_Stay.trip_id = 34;

-- Step 3: daily expenses = city daily expense x days x travellers
--         days = end_date - start_date + 1
SELECT City.avg_daily_expense * (DATEDIFF(Trip.end_date, Trip.start_date) + 1) * Trip.num_travellers
       AS daily_expense_cost
FROM Trip
JOIN City ON Trip.dest_city_id = City.city_id
WHERE Trip.trip_id = 34;

-- Step 4: compare with the budget of the trip
SELECT budget FROM Trip WHERE trip_id = 34;
-- Result: 3600 + 22400 + 16000 = 42000, which is more than 35000, so the trip is over budget.

-- =====================================================================
-- Q6. DESTINATION SUGGESTIONS for customer 11 (Delhi, likes Hill places)
-- =====================================================================
-- Step 1: what type does the customer like?
SELECT preferred_type FROM Customer WHERE customer_id = 11;

-- Step 2: which city types did the customer already visit?
SELECT DISTINCT City.city_type
FROM Trip
JOIN City ON Trip.dest_city_id = City.city_id
WHERE Trip.customer_id = 11 AND Trip.status = 'Completed';

-- Step 3: cities of that type that the customer has NOT visited yet
SELECT city_name, city_type, avg_daily_expense
FROM City
WHERE city_type = 'Hill'
  AND city_id NOT IN (SELECT dest_city_id FROM Trip WHERE customer_id = 11);

-- Step 4: cheapest fare from Delhi to the suggested city (Shimla) ...
SELECT MIN(Route.fare_per_person) AS cheapest_fare
FROM Route
JOIN Transport_Hub AS FromHub ON Route.from_hub_id = FromHub.hub_id
JOIN Transport_Hub AS ToHub   ON Route.to_hub_id   = ToHub.hub_id
JOIN City AS FromCity         ON FromHub.city_id   = FromCity.city_id
JOIN City AS ToCity           ON ToHub.city_id     = ToCity.city_id
WHERE FromCity.city_name = 'Delhi' AND ToCity.city_name = 'Shimla';

-- Step 5: ... and cheapest hotel in that city
SELECT MIN(Hotel.price_per_night) AS cheapest_hotel
FROM Hotel
JOIN City ON Hotel.city_id = City.city_id
WHERE City.city_name = 'Shimla';
-- Check by hand: fare x 2 (both ways) x travellers + hotel x nights + daily expense x days x travellers
-- must be less than or equal to the customer's budget.

-- =====================================================================
-- Q7. GROUP BY and HAVING
-- =====================================================================
-- Q7a. Number of trips of each customer, only customers with 2 or more trips
SELECT Customer.customer_name, COUNT(Trip.trip_id) AS number_of_trips
FROM Customer
JOIN Trip ON Customer.customer_id = Trip.customer_id
GROUP BY Customer.customer_name
HAVING COUNT(Trip.trip_id) >= 2
ORDER BY number_of_trips DESC;

-- Q7b. How many times each city was visited (completed trips only, cities visited more than once)
SELECT City.city_name, COUNT(Trip.trip_id) AS times_visited
FROM Trip
JOIN City ON Trip.dest_city_id = City.city_id
WHERE Trip.status = 'Completed'
GROUP BY City.city_name
HAVING COUNT(Trip.trip_id) > 1
ORDER BY times_visited DESC;

-- Q7c. Total spent on each kind of expense
SELECT category, SUM(amount) AS total_spent
FROM Trip_Expense
GROUP BY category
ORDER BY total_spent DESC;

-- Q7d. Average hotel price in each city
SELECT City.city_name, AVG(Hotel.price_per_night) AS average_price, COUNT(Hotel.hotel_id) AS hotels
FROM Hotel
JOIN City ON Hotel.city_id = City.city_id
GROUP BY City.city_name
ORDER BY average_price;

-- Q7e. Customers whose hotel bills add up to more than Rs. 20000
SELECT Customer.customer_name, SUM(Trip_Stay.amount) AS total_hotel_bill
FROM Customer
JOIN Trip      ON Customer.customer_id = Trip.customer_id
JOIN Trip_Stay ON Trip.trip_id = Trip_Stay.trip_id
GROUP BY Customer.customer_name
HAVING SUM(Trip_Stay.amount) > 20000
ORDER BY total_hotel_bill DESC;

-- =====================================================================
-- Q8. SIMPLE SUBQUERIES
-- =====================================================================
-- Q8a. Hotels that cost more than the average hotel
SELECT hotel_name, price_per_night
FROM Hotel
WHERE price_per_night > (SELECT AVG(price_per_night) FROM Hotel)
ORDER BY price_per_night DESC;

-- Q8b. Cities that have no railway station
SELECT city_name
FROM City
WHERE city_id NOT IN (SELECT city_id FROM Transport_Hub WHERE hub_type = 'Railway');

-- Q8c. Customers who have never taken a trip (no rows with the sample data)
SELECT customer_name
FROM Customer
WHERE customer_id NOT IN (SELECT customer_id FROM Trip);

-- Q8d. The most expensive hotel
SELECT hotel_name, price_per_night
FROM Hotel
WHERE price_per_night = (SELECT MAX(price_per_night) FROM Hotel);

-- =====================================================================
-- Q9. UPCOMING TRIPS (not completed yet)
-- =====================================================================
SELECT Trip.trip_id, Customer.customer_name, City.city_name, Trip.start_date, Trip.status
FROM Trip
JOIN Customer ON Trip.customer_id = Customer.customer_id
JOIN City     ON Trip.dest_city_id = City.city_id
WHERE Trip.status = 'Planned' OR Trip.status = 'Confirmed'
ORDER BY Trip.start_date;

-- =====================================================================
-- Q10. ATTRACTIONS in Mussoorie, cheapest entry first
-- =====================================================================
SELECT Attraction.attraction_name, Attraction.category, Attraction.entry_fee
FROM Attraction
JOIN City ON Attraction.city_id = City.city_id
WHERE City.city_name = 'Mussoorie'
ORDER BY Attraction.entry_fee;
