const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const transactionsController = require('../controllers/transactionsController');
const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Get dashboard statistics
router.get('/stats/dashboard', authenticateToken, transactionsController.getDashboardStats);

// Get all transactions
router.get('/', authenticateToken, transactionsController.getTransactions);

// Get single transaction
router.get('/:id', authenticateToken, [param('id').isUUID().withMessage('Invalid transaction ID')], transactionsController.getTransaction);

// Create transaction (staff and above)
router.post(
  '/',
  authenticateToken,
  requireRole('admin', 'manager', 'staff'),
  [
    body('item_id').isUUID().withMessage('Valid item ID is required'),
    body('transaction_type').isIn(['in', 'out', 'adjustment', 'transfer']).withMessage('Invalid transaction type'),
    body('quantity').isFloat({ min: 0.01 }).withMessage('Valid quantity is required'),
    body('unit_price').optional().isFloat({ min: 0 }),
    body('reference_number').optional().isString(),
    body('notes').optional().isString(),
  ],
  transactionsController.createTransaction
);

module.exports = router;
