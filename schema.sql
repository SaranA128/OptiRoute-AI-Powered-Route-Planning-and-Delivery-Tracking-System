-- Create database if not exists
CREATE DATABASE IF NOT EXISTS delivery_optimizer;
USE delivery_optimizer;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('manager', 'driver') NOT NULL,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Deliveries Table
CREATE TABLE IF NOT EXISTS deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    address VARCHAR(255) NOT NULL,
    lat DECIMAL(10, 8),
    lng DECIMAL(11, 8),
    customer_name VARCHAR(100),
    customer_phone VARCHAR(20),
    notes TEXT,
    status ENUM('pending', 'assigned', 'in_progress', 'delivered', 'failed') DEFAULT 'pending',
    driver_id INT NULL,
    tracking_token VARCHAR(36) UNIQUE NOT NULL,
    route_id INT NULL,
    stop_order INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP NULL,
    FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Routes Table
CREATE TABLE IF NOT EXISTS routes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id INT NULL,
    date DATE NOT NULL,
    delivery_ids JSON,
    optimized_order JSON,
    total_distance DECIMAL(8, 2),
    status ENUM('planned', 'active', 'completed') DEFAULT 'planned',
    depot_lat DECIMAL(10, 8) NOT NULL,
    depot_lng DECIMAL(11, 8) NOT NULL,
    started_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Driver Locations Table (For real-time tracking history)
CREATE TABLE IF NOT EXISTS driver_locations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id INT NOT NULL,
    lat DECIMAL(10, 8) NOT NULL,
    lng DECIMAL(11, 8) NOT NULL,
    route_id INT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Delivery Proofs Table
CREATE TABLE IF NOT EXISTS delivery_proofs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    delivery_id INT UNIQUE NOT NULL,
    image_path VARCHAR(255) NULL,
    note TEXT NULL,
    delivered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Data Insertion (Using INSERT IGNORE as specified)
-- password is bcrypt hash of "Admin@123"
INSERT IGNORE INTO users (name, email, password, role, phone, is_active) VALUES
('System Manager', 'admin@demo.com', '$2b$10$cUSzmudHOeDXCF6eToP3buHZULwxuuJ/J5WZYeFkStg7HBpy2uCcW', 'manager', '1234567890', 1),
('Karthik Raja', 'driver@demo.com', '$2b$10$cUSzmudHOeDXCF6eToP3buHZULwxuuJ/J5WZYeFkStg7HBpy2uCcW', 'driver', '9876543210', 1);
