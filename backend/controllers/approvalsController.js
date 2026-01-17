const { Pool } = require('pg');
const { validationResult } = require('express-validator');
const { broadcastApprovalUpdate, broadcastInventoryUpdate, broadcastTransactionUpdate } = require('../services/realtime');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'breeder_farm_inventory',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Get all approval requests
const getApprovalRequests = async (req, res) => {
  try {
    const { status = 'pending' } = req.query;

    let query = `
      SELECT 
        ar.*,
        t.transaction_type,
        t.quantity,
        t.item_id,
        i.name as item_name,
        i.item_code,
        u1.username as requested_by_username,
        u2.username as reviewed_by_username
      FROM approval_requests ar
      JOIN transactions t ON ar.transaction_id = t.id
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u1 ON ar.requested_by = u1.id
      LEFT JOIN users u2 ON ar.reviewed_by = u2.id
      WHERE ar.status = $1
      ORDER BY ar.created_at DESC
    `;

    const result = await pool.query(query, [status]);

    res.json({
      success: true,
      approvalRequests: result.rows,
    });
  } catch (error) {
    console.error('Get approval requests error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get single approval request
const getApprovalRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT 
        ar.*,
        t.*,
        i.name as item_name,
        i.item_code,
        i.current_stock,
        u1.username as requested_by_username,
        u2.username as reviewed_by_username
      FROM approval_requests ar
      JOIN transactions t ON ar.transaction_id = t.id
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u1 ON ar.requested_by = u1.id
      LEFT JOIN users u2 ON ar.reviewed_by = u2.id
      WHERE ar.id = $1
    `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Approval request not found' });
    }

    res.json({
      success: true,
      approvalRequest: result.rows[0],
    });
  } catch (error) {
    console.error('Get approval request error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Approve transaction
const approveTransaction = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { review_notes } = req.body;

    // Get approval request with transaction details
    const approvalResult = await pool.query(
      `
      SELECT ar.*, t.*, i.current_stock
      FROM approval_requests ar
      JOIN transactions t ON ar.transaction_id = t.id
      JOIN items i ON t.item_id = i.id
      WHERE ar.id = $1
    `,
      [id]
    );

    if (approvalResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Approval request not found' });
    }

    const approval = approvalResult.rows[0];
    const transaction = approval;

    if (approval.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Approval request already processed' });
    }

    // Check stock for 'out' transactions
    if (transaction.transaction_type === 'out' && transaction.quantity > transaction.current_stock) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${transaction.current_stock}`,
      });
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Update transaction status
      await client.query(
        `UPDATE transactions 
        SET status = 'approved', approved_by = $1, approved_at = CURRENT_TIMESTAMP
        WHERE id = $2`,
        [req.user.id, transaction.id]
      );

      // Update stock
      if (transaction.transaction_type === 'in') {
        await client.query('UPDATE items SET current_stock = current_stock + $1 WHERE id = $2', [
          transaction.quantity,
          transaction.item_id,
        ]);
      } else if (transaction.transaction_type === 'out') {
        await client.query('UPDATE items SET current_stock = current_stock - $1 WHERE id = $2', [
          transaction.quantity,
          transaction.item_id,
        ]);
      } else if (transaction.transaction_type === 'adjustment') {
        await client.query('UPDATE items SET current_stock = $1 WHERE id = $2', [
          transaction.quantity,
          transaction.item_id,
        ]);
      }

      // Update approval request
      await client.query(
        `UPDATE approval_requests 
        SET status = 'approved', reviewed_by = $1, review_notes = $2, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = $3`,
        [req.user.id, review_notes || null, id]
      );

      await client.query('COMMIT');

      // Get updated transaction
      const updatedTransaction = await pool.query(
        'SELECT * FROM transactions WHERE id = $1',
        [transaction.id]
      );

      // Broadcast realtime updates
      await broadcastApprovalUpdate('transaction_approved', {
        approval_id: id,
        transaction: updatedTransaction.rows[0],
        approved_by: req.user.username
      });

      await broadcastTransactionUpdate('transaction_status_changed', {
        transaction_id: transaction.id,
        status: 'approved',
        approved_by: req.user.username
      });

      // Get current stock for broadcast
      const currentStockResult = await pool.query('SELECT current_stock FROM items WHERE id = $1', [transaction.item_id]);
      const newStock = currentStockResult.rows[0].current_stock;

      await broadcastInventoryUpdate('stock_updated', {
        item_id: transaction.item_id,
        item_name: transaction.name,
        transaction_type: transaction.transaction_type,
        quantity: transaction.quantity,
        new_stock: newStock
      });

      res.json({
        success: true,
        message: 'Transaction approved successfully',
        transaction: updatedTransaction.rows[0],
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Approve transaction error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Reject transaction
const rejectTransaction = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { id } = req.params;
    const { review_notes } = req.body;

    // Get approval request
    const approvalResult = await pool.query('SELECT * FROM approval_requests WHERE id = $1', [id]);

    if (approvalResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Approval request not found' });
    }

    const approval = approvalResult.rows[0];

    if (approval.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Approval request already processed' });
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Update transaction status
      await client.query(
        `UPDATE transactions 
        SET status = 'rejected'
        WHERE id = $1`,
        [approval.transaction_id]
      );

      // Update approval request
      await client.query(
        `UPDATE approval_requests 
        SET status = 'rejected', reviewed_by = $1, review_notes = $2, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = $3`,
        [req.user.id, review_notes || 'Transaction rejected', id]
      );

      await client.query('COMMIT');

      // Broadcast realtime updates
      await broadcastApprovalUpdate('transaction_rejected', {
        approval_id: id,
        transaction_id: approval.transaction_id,
        rejected_by: req.user.username
      });

      await broadcastTransactionUpdate('transaction_status_changed', {
        transaction_id: approval.transaction_id,
        status: 'rejected',
        rejected_by: req.user.username
      });

      res.json({
        success: true,
        message: 'Transaction rejected successfully',
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Reject transaction error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getApprovalRequests,
  getApprovalRequest,
  approveTransaction,
  rejectTransaction,
};
