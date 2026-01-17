const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'breeder_farm_inventory',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

/**
 * Audit logging middleware
 * Logs user actions to audit_logs table
 */
const auditLog = async (req, res, next) => {
  // Store original json method
  const originalJson = res.json;

  // Override json method to capture response
  res.json = function (data) {
    // Log the action after response is sent
    setImmediate(async () => {
      try {
        const userId = req.user?.id || null;
        const action = req.method + ' ' + req.path;
        const entityType = getEntityType(req.path);
        const entityId = req.params?.id || null;
        const ipAddress = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('user-agent') || '';

        // Extract changes from request body (for POST/PUT)
        let changes = null;
        if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
          changes = {
            before: null,
            after: req.body,
            response: data?.success ? 'success' : 'error',
          };
        }

        // Insert audit log
        await pool.query(
          `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, changes, ip_address, user_agent)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [userId, action, entityType, entityId, changes ? JSON.stringify(changes) : null, ipAddress, userAgent]
        );
      } catch (error) {
        // Don't fail the request if audit logging fails
        console.error('Audit logging error:', error);
      }
    });

    // Call original json method
    return originalJson.call(this, data);
  };

  next();
};

/**
 * Helper function to extract entity type from route path
 */
const getEntityType = (path) => {
  if (path.includes('/items')) return 'item';
  if (path.includes('/transactions')) return 'transaction';
  if (path.includes('/approvals')) return 'approval';
  if (path.includes('/auth')) return 'user';
  return 'system';
};

module.exports = auditLog;
