const express = require('express');
const router = express.Router();
const { param, body } = require('express-validator');
const approvalsController = require('../controllers/approvalsController');
const authenticateToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

// Get all approval requests (admin and manager only)
router.get(
  '/',
  authenticateToken,
  requireRole('admin', 'manager'),
  approvalsController.getApprovalRequests
);

// Get single approval request (admin and manager only)
router.get(
  '/:id',
  authenticateToken,
  requireRole('admin', 'manager'),
  [param('id').isUUID().withMessage('Invalid approval request ID')],
  approvalsController.getApprovalRequest
);

// Approve transaction (admin and manager only)
router.post(
  '/:id/approve',
  authenticateToken,
  requireRole('admin', 'manager'),
  [
    param('id').isUUID().withMessage('Invalid approval request ID'),
    body('review_notes').optional().isString(),
  ],
  approvalsController.approveTransaction
);

// Reject transaction (admin and manager only)
router.post(
  '/:id/reject',
  authenticateToken,
  requireRole('admin', 'manager'),
  [
    param('id').isUUID().withMessage('Invalid approval request ID'),
    body('review_notes').optional().isString(),
  ],
  approvalsController.rejectTransaction
);

module.exports = router;
