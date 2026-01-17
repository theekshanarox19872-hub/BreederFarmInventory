const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not found. Realtime features will be disabled.');
}

const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

/**
 * Broadcast inventory update to connected clients
 */
const broadcastInventoryUpdate = async (event, data) => {
  if (!supabase) {
    console.log(`[Realtime Disabled] Broadcasting ${event}:`, data);
    return;
  }

  try {
    await supabase.channel('inventory-updates').send({
      type: 'broadcast',
      event: event,
      payload: data
    });
    console.log(`[Realtime] Broadcasted inventory ${event}:`, data);
  } catch (error) {
    console.error('Realtime broadcast error:', error);
  }
};

/**
 * Broadcast transaction update to connected clients
 */
const broadcastTransactionUpdate = async (event, data) => {
  if (!supabase) {
    console.log(`[Realtime Disabled] Broadcasting ${event}:`, data);
    return;
  }

  try {
    await supabase.channel('transaction-updates').send({
      type: 'broadcast',
      event: event,
      payload: data
    });
    console.log(`[Realtime] Broadcasted transaction ${event}:`, data);
  } catch (error) {
    console.error('Realtime broadcast error:', error);
  }
};

/**
 * Broadcast approval update to connected clients
 */
const broadcastApprovalUpdate = async (event, data) => {
  if (!supabase) {
    console.log(`[Realtime Disabled] Broadcasting ${event}:`, data);
    return;
  }

  try {
    await supabase.channel('approval-updates').send({
      type: 'broadcast',
      event: event,
      payload: data
    });
    console.log(`[Realtime] Broadcasted approval ${event}:`, data);
  } catch (error) {
    console.error('Realtime broadcast error:', error);
  }
};

/**
 * Broadcast stock alert to connected clients
 */
const broadcastStockAlert = async (alert) => {
  if (!supabase) {
    console.log(`[Realtime Disabled] Broadcasting stock alert:`, alert);
    return;
  }

  try {
    await supabase.channel('alert-updates').send({
      type: 'broadcast',
      event: 'stock_alert',
      payload: alert
    });
    console.log(`[Realtime] Broadcasted stock alert:`, alert);
  } catch (error) {
    console.error('Realtime broadcast error:', error);
  }
};

module.exports = {
  broadcastInventoryUpdate,
  broadcastTransactionUpdate,
  broadcastApprovalUpdate,
  broadcastStockAlert,
};
