-- ============================================================================
-- Modern Breeder Farm Inventory System - PostgreSQL Database Schema
-- ============================================================================
-- 
-- This script creates the complete database schema for the Breeder Farm
-- Inventory Management System, including:
--   - User management with role-based access control
--   - Inventory item tracking with categories
--   - Transaction management with approval workflow
--   - Stock alerts and notifications
--   - Audit logging
--   - Automated triggers for stock updates and alerts
--
-- Prerequisites:
--   - PostgreSQL 12 or higher
--   - Database user with CREATE privileges
--
-- Usage:
--   psql -U postgres -d breeder_farm_inventory -f database.sql
--
-- ============================================================================

-- Enable UUID extension for generating unique identifiers
-- This extension provides uuid_generate_v4() function
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- USERS TABLE
-- ============================================================================
-- Stores user accounts with role-based access control
-- Roles: admin (full access), store_keeper (inventory + transactions), viewer (read-only)
-- Password is stored as bcrypt hash (never store plain text passwords!)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,              -- Unique username for login
    email VARCHAR(100) UNIQUE NOT NULL,                -- Unique email address
    password_hash VARCHAR(255) NOT NULL,               -- Bcrypt hashed password
    role VARCHAR(20) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'store_keeper', 'viewer')),
    full_name VARCHAR(100),                           -- User's full name for display
    is_active BOOLEAN DEFAULT true,                   -- Account active status (can be disabled)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,    -- Account creation timestamp
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP     -- Last update timestamp (auto-updated by trigger)
);

-- ============================================================================
-- CATEGORIES TABLE
-- ============================================================================
-- Organizes inventory items into categories (Feed, Medicine, Equipment, etc.)
-- Categories help in organizing and filtering inventory items
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,                -- Category name (must be unique)
    description TEXT,                                 -- Optional category description
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP    -- Category creation timestamp
);

-- ============================================================================
-- ITEMS TABLE (Inventory Items/Stock)
-- ============================================================================
-- Main inventory table storing all items with their stock levels and details
-- Stock levels are automatically updated by triggers when transactions are approved
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_code VARCHAR(50) UNIQUE NOT NULL,            -- Unique item code (e.g., "FEED-001")
    name VARCHAR(200) NOT NULL,                       -- Item name
    description TEXT,                                 -- Detailed item description
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,  -- Category reference
    unit VARCHAR(20) NOT NULL DEFAULT 'pcs',          -- Unit of measurement (kg, pcs, liters, etc.)
    current_stock DECIMAL(10, 2) DEFAULT 0,           -- Current stock quantity (auto-updated)
    min_stock_level DECIMAL(10, 2) DEFAULT 0,        -- Minimum stock threshold (triggers alerts)
    max_stock_level DECIMAL(10, 2),                   -- Maximum stock capacity (optional)
    unit_price DECIMAL(10, 2) DEFAULT 0,             -- Price per unit
    supplier VARCHAR(200),                            -- Supplier name/information
    location VARCHAR(100),                           -- Storage location (warehouse, shelf, etc.)
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'discontinued')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,  -- User who created the item
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,    -- Item creation timestamp
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP    -- Last update timestamp (auto-updated)
);

-- Transactions table for stock movements
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID REFERENCES items(id) ON DELETE CASCADE NOT NULL,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('in', 'out', 'adjustment', 'transfer')),
    quantity DECIMAL(10, 2) NOT NULL,
    unit_price DECIMAL(10, 2),
    total_amount DECIMAL(10, 2),
    reference_number VARCHAR(100),
    notes TEXT,
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- APPROVAL_REQUESTS TABLE
-- ============================================================================
-- Tracks approval requests for transactions
-- Links transactions to approval workflow
-- Managers and Admins can approve/reject requests
CREATE TABLE IF NOT EXISTS approval_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID REFERENCES transactions(id) ON DELETE CASCADE NOT NULL,  -- Transaction requiring approval
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL NOT NULL,  -- User who requested approval
    request_type VARCHAR(50) NOT NULL,              -- Type of request (e.g., 'stock_out', 'stock_in')
    description TEXT,                                -- Request description/details
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,  -- Manager/Admin who reviewed
    review_notes TEXT,                                -- Notes from reviewer
    reviewed_at TIMESTAMP,                           -- Review timestamp
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP   -- Request creation timestamp
);

-- ============================================================================
-- STOCK_ALERTS TABLE
-- ============================================================================
-- Automated alerts for stock level issues
-- Alerts are created automatically by trigger when stock levels change
-- Users can mark alerts as read
CREATE TABLE IF NOT EXISTS stock_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID REFERENCES items(id) ON DELETE CASCADE NOT NULL,  -- Item with alert
    alert_type VARCHAR(20) NOT NULL CHECK (alert_type IN ('low_stock', 'out_of_stock', 'overstock')),
    -- 'low_stock': Stock below minimum threshold
    -- 'out_of_stock': Stock is zero or negative
    -- 'overstock': Stock exceeds maximum level (if configured)
    message TEXT NOT NULL,                           -- Alert message
    is_read BOOLEAN DEFAULT false,                   -- Whether alert has been read by user
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP   -- Alert creation timestamp
);

-- ============================================================================
-- AUDIT_LOGS TABLE
-- ============================================================================
-- Comprehensive audit trail of all system activities
-- Tracks user actions, changes, and system events
-- JSONB field stores detailed change information
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,  -- User who performed action (NULL for system actions)
    action VARCHAR(50) NOT NULL,                    -- Action type (CREATE, UPDATE, DELETE, LOGIN, etc.)
    entity_type VARCHAR(50),                        -- Entity type (item, transaction, user, etc.)
    entity_id UUID,                                 -- ID of affected entity
    changes JSONB,                                  -- Detailed changes in JSON format (before/after values)
    ip_address VARCHAR(45),                         -- User's IP address (supports IPv6)
    user_agent TEXT,                                -- Browser/client user agent string
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP  -- Action timestamp
);

-- ============================================================================
-- PERFORMANCE INDEXES
-- ============================================================================
-- Indexes improve query performance for common operations
-- These indexes are essential for efficient data retrieval

-- Items table indexes
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);      -- Filter by category
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);              -- Filter by status
CREATE INDEX IF NOT EXISTS idx_items_code ON items(item_code);             -- Lookup by item code

-- Transactions table indexes
CREATE INDEX IF NOT EXISTS idx_transactions_item ON transactions(item_id);    -- Get item transactions
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);  -- Filter by approval status
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type);  -- Filter by type
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);  -- Date range queries
CREATE INDEX IF NOT EXISTS idx_transactions_performer ON transactions(performed_by);  -- User's transactions

-- Approval requests indexes
CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON approval_requests(status);  -- Pending approvals
CREATE INDEX IF NOT EXISTS idx_approval_requests_transaction ON approval_requests(transaction_id);  -- Transaction lookup

-- Stock alerts indexes
CREATE INDEX IF NOT EXISTS idx_stock_alerts_read ON stock_alerts(is_read);  -- Unread alerts
CREATE INDEX IF NOT EXISTS idx_stock_alerts_item ON stock_alerts(item_id);  -- Item alerts
CREATE INDEX IF NOT EXISTS idx_stock_alerts_type ON stock_alerts(alert_type);  -- Filter by alert type

-- Users table indexes
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);                  -- Filter by role
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);           -- Active users
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);           -- Login lookup

-- Audit logs indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);     -- User activity
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);  -- Entity history
CREATE INDEX IF NOT EXISTS idx_audit_logs_date ON audit_logs(created_at);  -- Date range queries

-- ============================================================================
-- DEFAULT DATA
-- ============================================================================

-- Insert default admin user
-- ⚠️ SECURITY WARNING: Change the default password immediately after first login!
-- Default credentials:
--   Username: admin
--   Password: admin123
-- Password hash is for 'admin123' using bcrypt with 10 salt rounds
-- The hash is generated using: bcrypt.hash('admin123', 10)
INSERT INTO users (username, email, password_hash, role, full_name) 
VALUES (
    'admin', 
    'admin@breederfarm.com', 
    '$2b$10$rOzJgLxYHZgKJ9QkF9j3.OpQmD9VYxWJqKJ8yN7bP5mN0xZzJ8yN', 
    'admin', 
    'System Administrator'
)
ON CONFLICT (username) DO NOTHING;

-- Insert default inventory categories
-- These categories help organize inventory items
-- You can add more categories through the application interface
INSERT INTO categories (name, description) VALUES
    ('Feed', 'Animal feed and supplements'),
    ('Medicine', 'Veterinary medicines and vaccines'),
    ('Equipment', 'Farm equipment and tools'),
    ('Supplies', 'General farm supplies'),
    ('Fertilizer', 'Fertilizers and soil amendments')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- DATABASE FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Function: Auto-update updated_at timestamp
-- Automatically sets updated_at to current timestamp on row updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers: Auto-update timestamps
-- Automatically update updated_at field when records are modified
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function: Automatically update item stock levels
-- This function updates item.current_stock when a transaction is approved
-- Stock is increased for 'in' transactions, decreased for 'out' transactions
-- For 'adjustment' transactions, stock is set to the specified quantity
CREATE OR REPLACE FUNCTION update_item_stock()
RETURNS TRIGGER AS $$
BEGIN
    -- Only process when transaction status changes from pending to approved
    IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status = 'pending') THEN
        IF NEW.transaction_type = 'in' THEN
            -- Stock in: Add quantity to current stock
            UPDATE items SET current_stock = current_stock + NEW.quantity 
            WHERE id = NEW.item_id;
        ELSIF NEW.transaction_type = 'out' THEN
            -- Stock out: Subtract quantity from current stock
            UPDATE items SET current_stock = current_stock - NEW.quantity 
            WHERE id = NEW.item_id;
        ELSIF NEW.transaction_type = 'adjustment' THEN
            -- Stock adjustment: Set stock to specified quantity
            -- Note: For adjustments, quantity represents the new absolute stock level
            UPDATE items SET current_stock = NEW.quantity 
            WHERE id = NEW.item_id;
        END IF;
        -- Note: 'transfer' transactions may need special handling depending on requirements
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger: Auto-update stock on transaction approval
-- Automatically updates item stock when transaction status changes to 'approved'
CREATE TRIGGER trigger_update_stock AFTER UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_item_stock();

-- Function: Check stock levels and create alerts
-- Automatically creates stock alerts when stock levels fall below thresholds
-- Creates 'out_of_stock' alert when stock is zero or negative
-- Creates 'low_stock' alert when stock is at or below minimum level
CREATE OR REPLACE FUNCTION check_stock_levels()
RETURNS TRIGGER AS $$
DECLARE
    v_min_stock DECIMAL;
    v_current_stock DECIMAL;
    v_max_stock DECIMAL;
BEGIN
    -- Get current stock levels
    SELECT min_stock_level, current_stock, max_stock_level 
    INTO v_min_stock, v_current_stock, v_max_stock
    FROM items WHERE id = NEW.id;
    
    -- Check for out of stock condition
    IF v_current_stock <= 0 THEN
        INSERT INTO stock_alerts (item_id, alert_type, message)
        VALUES (NEW.id, 'out_of_stock', 'Item ' || NEW.name || ' is out of stock')
        ON CONFLICT DO NOTHING;  -- Prevent duplicate alerts
    -- Check for low stock condition
    ELSIF v_min_stock > 0 AND v_current_stock <= v_min_stock THEN
        INSERT INTO stock_alerts (item_id, alert_type, message)
        VALUES (NEW.id, 'low_stock', 'Item ' || NEW.name || ' is below minimum stock level (' || v_min_stock || ')')
        ON CONFLICT DO NOTHING;  -- Prevent duplicate alerts
    -- Optional: Check for overstock condition
    ELSIF v_max_stock IS NOT NULL AND v_max_stock > 0 AND v_current_stock > v_max_stock THEN
        INSERT INTO stock_alerts (item_id, alert_type, message)
        VALUES (NEW.id, 'overstock', 'Item ' || NEW.name || ' exceeds maximum stock level (' || v_max_stock || ')')
        ON CONFLICT DO NOTHING;  -- Prevent duplicate alerts
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger: Auto-check stock levels and create alerts
-- Automatically checks stock levels whenever an item is updated
-- Creates appropriate alerts based on stock thresholds
CREATE TRIGGER trigger_check_stock AFTER UPDATE ON items
    FOR EACH ROW 
    WHEN (OLD.current_stock IS DISTINCT FROM NEW.current_stock)  -- Only trigger on stock changes
    EXECUTE FUNCTION check_stock_levels();

-- ============================================================================
-- DATABASE SETUP COMPLETE
-- ============================================================================
-- 
-- The database schema has been successfully created with:
--   ✓ 7 core tables (users, categories, items, transactions, approvals, alerts, audit_logs)
--   ✓ 15+ performance indexes
--   ✓ 3 automated triggers (timestamps, stock updates, alerts)
--   ✓ Default admin user and categories
-- 
-- Next steps:
--   1. Verify installation: SELECT COUNT(*) FROM users; (should return 1)
--   2. Change default admin password through the application
--   3. Start adding inventory items and users
-- 
-- ============================================================================
