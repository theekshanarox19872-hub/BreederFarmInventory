const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const itemsController = require('../controllers/itemsController');
const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Get all items (all authenticated users)
router.get('/', authenticateToken, itemsController.getItems);

// Get single item (all authenticated users)
router.get('/:id', authenticateToken, [param('id').isUUID().withMessage('Invalid item ID')], itemsController.getItem);

// Create item (staff and above)
router.post(
  '/',
  authenticateToken,
  requireRole('admin', 'manager', 'staff'),
  [
    body('item_code').notEmpty().withMessage('Item code is required'),
    body('name').notEmpty().withMessage('Item name is required'),
    body('unit').optional().isString(),
    body('current_stock').optional().isNumeric(),
    body('min_stock_level').optional().isNumeric(),
    body('max_stock_level').optional().isNumeric(),
    body('unit_price').optional().isNumeric(),
    body('status').optional().isIn(['active', 'inactive', 'discontinued']),
  ],
  itemsController.createItem
);

// Update item (staff and above)
router.put(
  '/:id',
  authenticateToken,
  requireRole('admin', 'manager', 'staff'),
  [
    param('id').isUUID().withMessage('Invalid item ID'),
    body('status').optional().isIn(['active', 'inactive', 'discontinued']),
  ],
  itemsController.updateItem
);

// Delete item (admin and manager only)
router.delete(
  '/:id',
  authenticateToken,
  requireRole('admin', 'manager'),
  [param('id').isUUID().withMessage('Invalid item ID')],
  itemsController.deleteItem
);

// Get categories
router.get('/categories/list', authenticateToken, itemsController.getCategories);

// Get stock alerts
router.get('/alerts/list', authenticateToken, itemsController.getStockAlerts);

// Mark alert as read
router.patch(
  '/alerts/:id/read',
  authenticateToken,
  [param('id').isUUID().withMessage('Invalid alert ID')],
  itemsController.markAlertRead
);

module.exports = router;
