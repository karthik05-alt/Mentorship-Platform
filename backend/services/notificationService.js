/**
 * In-App Notification Service
 * Stores persistent in-app notifications in MySQL `notifications` table.
 */

async function createNotification({ pool, userId, type, title, message }) {
  if (!userId) return null;
  try {
    const [res] = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, NOW())`,
      [userId, type, title, message]
    );
    console.log(`[NOTIFICATION CREATED] ID: ${res.insertId} | User: ${userId} | Title: "${title}"`);
    return res.insertId;
  } catch (err) {
    console.error("[NOTIFICATION CREATE ERROR]", err.message);
    return null;
  }
}

async function getNotificationsForUser({ pool, userId }) {
  if (!userId) return [];
  try {
    const [rows] = await pool.query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50`,
      [userId]
    );
    return rows;
  } catch (err) {
    console.error("[NOTIFICATION GET ERROR]", err.message);
    return [];
  }
}

async function markNotificationAsRead({ pool, notificationId, userId }) {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR ? IS NULL)`,
      [notificationId, userId || null, userId || null]
    );
    return true;
  } catch (err) {
    console.error("[NOTIFICATION READ ERROR]", err.message);
    return false;
  }
}

async function markAllNotificationsAsRead({ pool, userId }) {
  if (!userId) return false;
  try {
    await pool.query(
      `UPDATE notifications SET is_read = 1 WHERE user_id = ?`,
      [userId]
    );
    return true;
  } catch (err) {
    console.error("[NOTIFICATION READ ALL ERROR]", err.message);
    return false;
  }
}

module.exports = {
  createNotification,
  getNotificationsForUser,
  markNotificationAsRead,
  markAllNotificationsAsRead
};
