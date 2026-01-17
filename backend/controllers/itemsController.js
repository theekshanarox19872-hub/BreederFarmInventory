const { Pool } = require('pg');
const { validationResult } = require('express-validator');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'breeder_farm_inventory',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Get all items with filters
const getItems = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '', category = '', status = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        i.*,
        c.name as category_name,
        u.username as created_by_username
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN users u ON i.created_by = u.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (i.name ILIKE $${paramCount} OR i.item_code ILIKE $${paramCount} OR i.description ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    if (category) {
      paramCount++;
      query += ` AND c.id = $${paramCount}`;
      queryParams.push(category);
    }

    if (status) {
      paramCount++;
      query += ` AND i.status = $${paramCount}`;
      queryParams.push(status);
    }

    query += ` ORDER BY i.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM items i LEFT JOIN categories c ON i.category_id = c.id WHERE 1=1';
    const countParams = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND (i.name ILIKE $${countParamCount} OR i.item_code ILIKE $${countParamCount} OR i.description ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    if (category) {
      countParamCount++;
      countQuery += ` AND c.id = $${countParamCount}`;
      countParams.push(category);
    }

    if (status) {
      countParamCount++;
      countQuery += ` AND i.status = $${countParamCount}`;
      countParams.push(status);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      items: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get single item
const getItem = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT 
        i.*,
        c.name as category_name,
        u.username as created_by_username
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN users u ON i.created_by = u.id
      WHERE i.id = $1
    `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    res.json({
      success: true,
      item: result.rows[0],
    });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Create item
const createItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const {
      item_code,
      name,
      description,
      category_id,
      unit = 'pcs',
      current_stock = 0,
      min_stock_level = 0,
      max_stock_level,
      unit_price = 0,
      supplier,
      location,
      status = 'active',
    } = req.body;

    // Check if item_code already exists
    const existingItem = await pool.query('SELECT id FROM items WHERE item_code = $1', [item_code]);
    if (existingItem.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Item code already exists' });
    }

    const result = await pool.query(
      `INSERT INTO items (
        item_code, name, description, category_id, unit, current_stock,
        min_stock_level, max_stock_level, unit_price, supplier, location, status, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        item_code,
        name,
        description,
        category_id || null,
        unit,
        current_stock,
        min_stock_level,
        max_stock_level || null,
        unit_price,
        supplier || null,
        location || null,
        status,
        req.user.id,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Item created successfully',
      item: result.rows[0],
    });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Update item
const updateItem = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const {
      name,
      description,
      category_id,
      unit,
      min_stock_level,
      max_stock_level,
      unit_price,
      supplier,
      location,
      status,
    } = req.body;

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updates.push(`name = $${paramCount}`);
      values.push(name);
    }
    if (description !== undefined) {
      paramCount++;
      updates.push(`description = $${paramCount}`);
      values.push(description);
    }
    if (category_id !== undefined) {
      paramCount++;
      updates.push(`category_id = $${paramCount}`);
      values.push(category_id || null);
    }
    if (unit !== undefined) {
      paramCount++;
      updates.push(`unit = $${paramCount}`);
      values.push(unit);
    }
    if (min_stock_level !== undefined) {
      paramCount++;
      updates.push(`min_stock_level = $${paramCount}`);
      values.push(min_stock_level);
    }
    if (max_stock_level !== undefined) {
      paramCount++;
      updates.push(`max_stock_level = $${paramCount}`);
      values.push(max_stock_level || null);
    }
    if (unit_price !== undefined) {
      paramCount++;
      updates.push(`unit_price = $${paramCount}`);
      values.push(unit_price);
    }
    if (supplier !== undefined) {
      paramCount++;
      updates.push(`supplier = $${paramCount}`);
      values.push(supplier || null);
    }
    if (location !== undefined) {
      paramCount++;
      updates.push(`location = $${paramCount}`);
      values.push(location || null);
    }
    if (status !== undefined) {
      paramCount++;
      updates.push(`status = $${paramCount}`);
      values.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    paramCount++;
    values.push(id);

    const result = await pool.query(
      `UPDATE items SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    res.json({
      success: true,
      message: 'Item updated successfully',
      item: result.rows[0],
    });
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Delete item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM items WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    res.json({
      success: true,
      message: 'Item deleted successfully',
    });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get categories
const getCategories = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get stock alerts
const getStockAlerts = async (req, res) => {
  try {
    const { is_read = '' } = req.query;

    let query = `
      SELECT 
        sa.*,
        i.name as item_name,
        i.item_code,
        i.current_stock,
        i.min_stock_level
      FROM stock_alerts sa
      JOIN items i ON sa.item_id = i.id
      WHERE 1=1
    `;

    const params = [];
    if (is_read === 'false' || is_read === '') {
      query += ' AND sa.is_read = false';
    } else if (is_read === 'true') {
      query += ' AND sa.is_read = true';
    }

    query += ' ORDER BY sa.created_at DESC LIMIT 50';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      alerts: result.rows,
    });
  } catch (error) {
    console.error('Get stock alerts error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Mark alert as read
const markAlertRead = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('UPDATE stock_alerts SET is_read = true WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    res.json({
      success: true,
      message: 'Alert marked as read',
      alert: result.rows[0],
    });
  } catch (error) {
    console.error('Mark alert read error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  getCategories,
  getStockAlerts,
  markAlertRead,
};
