-- Database initialization script for MariaDB (Version 1.1 - Registration Number & 2FA support)
CREATE DATABASE IF NOT EXISTS library_past_papers;
USE library_past_papers;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    registration_number VARCHAR(100) UNIQUE NULL, -- Added for student login names in v1.1
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'operator', 'student') NOT NULL,
    status ENUM('active', 'restricted') NOT NULL DEFAULT 'active',
    otp_code VARCHAR(10) NULL,                    -- Added for 2FA validation in v1.1
    otp_expires_at TIMESTAMP NULL,                -- Added for 2FA expiration in v1.1
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Papers Table
CREATE TABLE IF NOT EXISTS papers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    faculty VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    semester VARCHAR(20) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_by INT NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Activity Logs Table
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action_type ENUM('login', 'download', 'upload', 'delete_paper', 'restrict_student', 'unrestrict_student', 'edit_paper', 'create_user', 'update_user', 'delete_user') NOT NULL,
    target_id INT NULL,
    ip_address VARCHAR(45) NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Seed initial Admin, Operator and Student accounts
-- Passwords correspond to "admin123", "operator123", "student123" respectively.
-- Salt: 'f0c055ee1e7c52d0a0b1717804473852'
INSERT INTO users (name, email, registration_number, password_hash, role, status)
VALUES 
('Library Admin', 'admin@library.com', NULL, 'f0c055ee1e7c52d0a0b1717804473852:61a9ce97c41e5512ab4f6a74bd1884c8e407965094964fe2045fccb818ea7850756277822094726c2c3f1681baa43f2614361343a00dc2b6855508957bfacece', 'admin', 'active'),
('Staff Operator', 'operator@library.com', NULL, 'f0c055ee1e7c52d0a0b1717804473852:a046e5bd0b77fd6a5a072d580fbd7e1bcbd6ba618e934fed67f2d38b432c793723b902267ac1cd5c8b7f4c6d670bf90160c980415a775a7cf935d73146134605', 'operator', 'active'),
('John Student', 'student@library.com', '234001', 'f0c055ee1e7c52d0a0b1717804473852:4e7cbda3639f5d6d83f527e3965a943a6ec039a14c2021d9325042bccb7dd53d1caa2b45b8a7b3a88f89a5762971e59ab339e1c09215329bde2c1f57a84b178a', 'student', 'active')
ON DUPLICATE KEY UPDATE id=id;
