const { Pool } = require('pg');
const { validationResult } = require('express-validator');
const { broadcastTransactionUpdate, broadcastInventoryUpdate } = require('../services/realtime');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'breeder_farm_inventory',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Get all transactions with filters
const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 50, type = '', status = '', item_id = '', date_from = '', date_to = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        t.*,
        i.name as item_name,
        i.item_code,
        u1.username as performed_by_username,
        u2.username as approved_by_username
      FROM transactions t
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u1 ON t.performed_by = u1.id
      LEFT JOIN users u2 ON t.approved_by = u2.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (type) {
      paramCount++;
      query += ` AND t.transaction_type = $${paramCount}`;
      queryParams.push(type);
    }

    if (status) {
      paramCount++;
      query += ` AND t.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (item_id) {
      paramCount++;
      query += ` AND t.item_id = $${paramCount}`;
      queryParams.push(item_id);
    }

    if (date_from) {
      paramCount++;
      query += ` AND t.created_at >= $${paramCount}`;
      queryParams.push(date_from);
    }

    if (date_to) {
      paramCount++;
      query += ` AND t.created_at <= $${paramCount}`;
      queryParams.push(date_to);
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM transactions t WHERE 1=1';
    const countParams = [];
    let countParamCount = 0;

    if (type) {
      countParamCount++;
      countQuery += ` AND t.transaction_type = $${countParamCount}`;
      countParams.push(type);
    }

    if (status) {
      countParamCount++;
      countQuery += ` AND t.status = $${countParamCount}`;
      countParams.push(status);
    }

    if (item_id) {
      countParamCount++;
      countQuery += ` AND t.item_id = $${countParamCount}`;
      countParams.push(item_id);
    }

    if (date_from) {
      countParamCount++;
      countQuery += ` AND t.created_at >= $${countParamCount}`;
      countParams.push(date_from);
    }

    if (date_to) {
      countParamCount++;
      countQuery += ` AND t.created_at <= $${countParamCount}`;
      countParams.push(date_to);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      transactions: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get single transaction
const getTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT 
        t.*,
        i.name as item_name,
        i.item_code,
        u1.username as performed_by_username,
        u2.username as approved_by_username
      FROM transactions t
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u1 ON t.performed_by = u1.id
      LEFT JOIN users u2 ON t.approved_by = u2.id
      WHERE t.id = $1
    `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({
      success: true,
      transaction: result.rows[0],
    });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Create transaction
const createTransaction = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { item_id, transaction_type, quantity, unit_price, reference_number, notes } = req.body;

    // Verify item exists
    const itemResult = await pool.query('SELECT id, name, current_stock FROM items WHERE id = $1', [item_id]);
    if (itemResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const item = itemResult.rows[0];

    // Check if stock is sufficient for 'out' transactions
    if (transaction_type === 'out' && item.current_stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${item.current_stock}`,
      });
    }

    // Calculate total amount
    const total_amount = (unit_price || 0) * quantity;

    // Determine status based on user role and transaction type
    // Staff can create pending transactions, admins/managers can auto-approve
    const status = req.user.role === 'admin' || req.user.role === 'manager' ? 'approved' : 'pending';

    let result;
    if (status === 'approved') {
      // Auto-approve and update stock
      result = await pool.query(
        `INSERT INTO transactions (
          item_id, transaction_type, quantity, unit_price, total_amount,
          reference_number, notes, performed_by, status, approved_by, approved_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP)
        RETURNING *`,
        [
          item_id,
          transaction_type,
          quantity,
          unit_price || null,
          total_amount,
          reference_number || null,
          notes || null,
          req.user.id,
          status,
          req.user.id,
        ]
      );

      // Update stock immediately
      if (transaction_type === 'in') {
        await pool.query('UPDATE items SET current_stock = current_stock + $1 WHERE id = $2', [quantity, item_id]);
      } else if (transaction_type === 'out') {
        await pool.query('UPDATE items SET current_stock = current_stock - $1 WHERE id = $2', [quantity, item_id]);
      } else if (transaction_type === 'adjustment') {
        await pool.query('UPDATE items SET current_stock = $1 WHERE id = $2', [quantity, item_id]);
      }

      // Create approval request record
      await pool.query(
        `INSERT INTO approval_requests (
          transaction_id, requested_by, request_type, description, status, reviewed_by, reviewed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
        [result.rows[0].id, req.user.id, transaction_type, notes || 'Auto-approved', 'approved', req.user.id]
      );
    } else {
      // Create pending transaction
      result = await pool.query(
        `INSERT INTO transactions (
          item_id, transaction_type, quantity, unit_price, total_amount,
          reference_number, notes, performed_by, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          item_id,
          transaction_type,
          quantity,
          unit_price || null,
          total_amount,
          reference_number || null,
          notes || null,
          req.user.id,
          status,
        ]
      );

      // Create approval request
      await pool.query(
        `INSERT INTO approval_requests (
          transaction_id, requested_by, request_type, description
        ) VALUES ($1, $2, $3, $4)`,
        [result.rows[0].id, req.user.id, transaction_type, notes || 'Transaction requires approval']
      );
    }

    // Broadcast realtime updates
    await broadcastTransactionUpdate('transaction_created', {
      transaction: result.rows[0],
      item: { id: item_id, name: item.name }
    });

    if (status === 'approved') {
      await broadcastInventoryUpdate('stock_updated', {
        item_id,
        item_name: item.name,
        transaction_type,
        quantity,
        new_stock: item.current_stock + (transaction_type === 'in' ? quantity : transaction_type === 'out' ? -quantity : 0)
      });
    }

    res.status(201).json({
      success: true,
      message: status === 'approved' ? 'Transaction created and approved' : 'Transaction created, pending approval',
      transaction: result.rows[0],
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const statsQueries = await Promise.all([
      // Total items
      pool.query('SELECT COUNT(*) as count FROM items WHERE status = $1', ['active']),
      // Low stock items
      pool.query('SELECT COUNT(*) as count FROM items WHERE current_stock <= min_stock_level AND status = $1', [
        'active',
      ]),
      // Pending approvals
      pool.query('SELECT COUNT(*) as count FROM transactions WHERE status = $1', ['pending']),
      // Total transactions today
      pool.query("SELECT COUNT(*) as count FROM transactions WHERE DATE(created_at) = CURRENT_DATE"),
      // Total stock value
      pool.query(
        'SELECT COALESCE(SUM(current_stock * unit_price), 0) as total FROM items WHERE status = $1',
        ['active']
      ),
    ]);

    const [
      totalItems,
      lowStockItems,
      pendingApprovals,
      todayTransactions,
      totalStockValue,
    ] = statsQueries.map((result) => result.rows[0]);

    res.json({
      success: true,
      stats: {
        totalItems: parseInt(totalItems.count),
        lowStockItems: parseInt(lowStockItems.count),
        pendingApprovals: parseInt(pendingApprovals.count),
        todayTransactions: parseInt(todayTransactions.count),
        totalStockValue: parseFloat(totalStockValue.total),
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  getDashboardStats,
};
