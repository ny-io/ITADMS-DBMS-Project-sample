-- =====================================================================
--  ITADMS : Integrated Travel & Accommodation Database Management System
--  File 01 : Database + 11 tables + constraints + indexes   (MySQL 8.0.16+)
-- =====================================================================
DROP DATABASE IF EXISTS itadms;
CREATE DATABASE itadms CHARACTER SET utf8mb4;
USE itadms;

-- ---------------------------------------------------------------------
-- 1. CITY  (home cities and destinations)
-- ---------------------------------------------------------------------
CREATE TABLE City (
    city_id            INT AUTO_INCREMENT,
    city_name          VARCHAR(60)  NOT NULL,
    state              VARCHAR(60)  NOT NULL,
    city_type          ENUM('Hill','Beach','Heritage','Adventure','Religious','City') NOT NULL,
    avg_daily_expense  DECIMAL(8,2) NOT NULL,          -- per person per day (food, local travel, etc.)
    CONSTRAINT pk_city           PRIMARY KEY (city_id),
    CONSTRAINT uq_city_name_st   UNIQUE (city_name, state),          -- candidate key
    CONSTRAINT chk_city_expense  CHECK (avg_daily_expense >= 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. CUSTOMER
-- ---------------------------------------------------------------------
CREATE TABLE Customer (
    customer_id     INT AUTO_INCREMENT,
    customer_name   VARCHAR(80)  NOT NULL,
    email           VARCHAR(100) NOT NULL,
    phone           CHAR(10)     NOT NULL,
    home_city_id    INT          NOT NULL,
    preferred_type  ENUM('Hill','Beach','Heritage','Adventure','Religious','City') NOT NULL,
    CONSTRAINT pk_customer       PRIMARY KEY (customer_id),
    CONSTRAINT uq_customer_email UNIQUE (email),                      -- candidate key
    CONSTRAINT uq_customer_phone UNIQUE (phone),                      -- candidate key
    CONSTRAINT chk_customer_phone CHECK (phone REGEXP '^[6-9][0-9]{9}$'),
    CONSTRAINT fk_customer_city  FOREIGN KEY (home_city_id) REFERENCES City(city_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. ATTRACTION  (weak-ish entity: belongs to one city)
-- ---------------------------------------------------------------------
CREATE TABLE Attraction (
    attraction_id    INT AUTO_INCREMENT,
    city_id          INT          NOT NULL,
    attraction_name  VARCHAR(100) NOT NULL,
    category         ENUM('Hill','Beach','Heritage','Adventure','Religious','City') NOT NULL,
    entry_fee        DECIMAL(8,2) NOT NULL DEFAULT 0,
    CONSTRAINT pk_attraction     PRIMARY KEY (attraction_id),
    CONSTRAINT uq_attraction     UNIQUE (city_id, attraction_name),
    CONSTRAINT chk_attraction_fee CHECK (entry_fee >= 0),
    CONSTRAINT fk_attraction_city FOREIGN KEY (city_id) REFERENCES City(city_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. TRANSPORT_HUB  (railway station / bus stand / airport)
-- ---------------------------------------------------------------------
CREATE TABLE Transport_Hub (
    hub_id    INT AUTO_INCREMENT,
    city_id   INT          NOT NULL,
    hub_name  VARCHAR(100) NOT NULL,
    hub_type  ENUM('Railway','Bus','Airport') NOT NULL,
    CONSTRAINT pk_hub        PRIMARY KEY (hub_id),
    CONSTRAINT uq_hub_name   UNIQUE (city_id, hub_name),             -- candidate key
    CONSTRAINT fk_hub_city   FOREIGN KEY (city_id) REFERENCES City(city_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. ROUTE  (one-directional link between two hubs)
--    NOTE: no ON DELETE/UPDATE actions here, because MySQL does not allow
--    CHECK constraints on columns that have referential actions.
-- ---------------------------------------------------------------------
CREATE TABLE Route (
    route_id         INT AUTO_INCREMENT,
    from_hub_id      INT          NOT NULL,
    to_hub_id        INT          NOT NULL,
    transport_mode   ENUM('Train','Bus','Flight') NOT NULL,
    fare_per_person  DECIMAL(8,2) NOT NULL,
    travel_time_min  INT          NOT NULL,
    CONSTRAINT pk_route        PRIMARY KEY (route_id),
    CONSTRAINT uq_route        UNIQUE (from_hub_id, to_hub_id, transport_mode),   -- candidate key
    CONSTRAINT chk_route_fare  CHECK (fare_per_person > 0),
    CONSTRAINT chk_route_time  CHECK (travel_time_min > 0),
    CONSTRAINT chk_route_hubs  CHECK (from_hub_id <> to_hub_id),
    CONSTRAINT fk_route_from   FOREIGN KEY (from_hub_id) REFERENCES Transport_Hub(hub_id),
    CONSTRAINT fk_route_to     FOREIGN KEY (to_hub_id)   REFERENCES Transport_Hub(hub_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. HOTEL
-- ---------------------------------------------------------------------
CREATE TABLE Hotel (
    hotel_id         INT AUTO_INCREMENT,
    city_id          INT          NOT NULL,
    hotel_name       VARCHAR(100) NOT NULL,
    star_category    TINYINT      NOT NULL,
    price_per_night  DECIMAL(10,2) NOT NULL,
    rating           DECIMAL(2,1) NOT NULL,
    CONSTRAINT pk_hotel        PRIMARY KEY (hotel_id),
    CONSTRAINT uq_hotel        UNIQUE (city_id, hotel_name),         -- candidate key
    CONSTRAINT chk_hotel_star  CHECK (star_category BETWEEN 1 AND 5),
    CONSTRAINT chk_hotel_price CHECK (price_per_night > 0),
    CONSTRAINT chk_hotel_rate  CHECK (rating BETWEEN 0 AND 5),
    CONSTRAINT fk_hotel_city   FOREIGN KEY (city_id) REFERENCES City(city_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. HOTEL_HUB_DISTANCE  (junction: Hotel M:N Transport_Hub)
--    A Mussoorie hotel can have a distance to Dehradun Railway Station.
-- ---------------------------------------------------------------------
CREATE TABLE Hotel_Hub_Distance (
    hotel_id     INT          NOT NULL,
    hub_id       INT          NOT NULL,
    distance_km  DECIMAL(6,1) NOT NULL,
    CONSTRAINT pk_hhd        PRIMARY KEY (hotel_id, hub_id),
    CONSTRAINT chk_hhd_dist  CHECK (distance_km >= 0),
    CONSTRAINT fk_hhd_hotel  FOREIGN KEY (hotel_id) REFERENCES Hotel(hotel_id)         ON DELETE CASCADE,
    CONSTRAINT fk_hhd_hub    FOREIGN KEY (hub_id)   REFERENCES Transport_Hub(hub_id)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. TRIP  (past, confirmed and planned trips live in the same table)
--    End-date > start-date and status rules are enforced by TRIGGERS (file 03).
-- ---------------------------------------------------------------------
CREATE TABLE Trip (
    trip_id         INT AUTO_INCREMENT,
    customer_id     INT           NOT NULL,
    dest_city_id    INT           NOT NULL,
    start_date      DATE          NOT NULL,
    end_date        DATE          NOT NULL,
    num_travellers  TINYINT       NOT NULL DEFAULT 1,
    budget          DECIMAL(10,2) NOT NULL,
    status          ENUM('Planned','Confirmed','Completed') NOT NULL DEFAULT 'Planned',
    CONSTRAINT pk_trip        PRIMARY KEY (trip_id),
    CONSTRAINT chk_trip_trav  CHECK (num_travellers BETWEEN 1 AND 20),
    CONSTRAINT chk_trip_budget CHECK (budget > 0),
    CONSTRAINT fk_trip_cust   FOREIGN KEY (customer_id)  REFERENCES Customer(customer_id),
    CONSTRAINT fk_trip_city   FOREIGN KEY (dest_city_id) REFERENCES City(city_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. TRIP_TRANSPORT  (junction: Trip M:N Route)
--    direction + leg_order let one trip use several routes, e.g.
--    Delhi -> Dehradun (train, leg 1) then Dehradun -> Mussoorie (bus, leg 2)
--    amount = fare x travellers at the time of the trip (historical snapshot)
-- ---------------------------------------------------------------------
CREATE TABLE Trip_Transport (
    trip_id    INT           NOT NULL,
    route_id   INT           NOT NULL,
    direction  ENUM('Onward','Return') NOT NULL,
    leg_order  TINYINT       NOT NULL DEFAULT 1,
    amount     DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_trip_transport PRIMARY KEY (trip_id, route_id, direction),
    CONSTRAINT chk_tt_amount     CHECK (amount >= 0),
    CONSTRAINT chk_tt_leg        CHECK (leg_order >= 1),
    CONSTRAINT fk_tt_trip   FOREIGN KEY (trip_id)  REFERENCES Trip(trip_id)   ON DELETE CASCADE,
    CONSTRAINT fk_tt_route  FOREIGN KEY (route_id) REFERENCES Route(route_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. TRIP_STAY  (junction: Trip M:N Hotel)
-- ---------------------------------------------------------------------
CREATE TABLE Trip_Stay (
    trip_id   INT           NOT NULL,
    hotel_id  INT           NOT NULL,
    nights    TINYINT       NOT NULL,
    amount    DECIMAL(10,2) NOT NULL,      -- price per night x nights at booking time
    CONSTRAINT pk_trip_stay   PRIMARY KEY (trip_id, hotel_id),
    CONSTRAINT chk_ts_nights  CHECK (nights > 0),
    CONSTRAINT chk_ts_amount  CHECK (amount >= 0),
    CONSTRAINT fk_ts_trip     FOREIGN KEY (trip_id)  REFERENCES Trip(trip_id)   ON DELETE CASCADE,
    CONSTRAINT fk_ts_hotel    FOREIGN KEY (hotel_id) REFERENCES Hotel(hotel_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. TRIP_EXPENSE  (food, local travel, shopping, other)
-- ---------------------------------------------------------------------
CREATE TABLE Trip_Expense (
    expense_id   INT AUTO_INCREMENT,
    trip_id      INT           NOT NULL,
    category     ENUM('Food','Local Travel','Shopping','Other') NOT NULL,
    amount       DECIMAL(10,2) NOT NULL,
    description  VARCHAR(150)  NULL,
    CONSTRAINT pk_trip_expense PRIMARY KEY (expense_id),
    CONSTRAINT chk_te_amount   CHECK (amount > 0),
    CONSTRAINT fk_te_trip      FOREIGN KEY (trip_id) REFERENCES Trip(trip_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- INDEXES on columns used often in searches
-- (InnoDB already indexes every FK column; these are the extra ones.)
-- ---------------------------------------------------------------------
CREATE INDEX idx_city_type          ON City(city_type);
CREATE INDEX idx_hotel_city_price   ON Hotel(city_id, price_per_night);
CREATE INDEX idx_hhd_hub_distance   ON Hotel_Hub_Distance(hub_id, distance_km);
CREATE INDEX idx_route_to_hub       ON Route(to_hub_id);
CREATE INDEX idx_hub_type           ON Transport_Hub(hub_type);
CREATE INDEX idx_trip_cust_status   ON Trip(customer_id, status);
CREATE INDEX idx_trip_dest          ON Trip(dest_city_id);
CREATE INDEX idx_expense_trip_cat   ON Trip_Expense(trip_id, category);

-- quick check

