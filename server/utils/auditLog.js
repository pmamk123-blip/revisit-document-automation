import { v4 as uuidv4 } from 'uuid';
import { query } from '../models/database.js';

/**
 * Log an action to the audit log
 * @param {Object} user - The user performing the action (from req.user)
 * @param {string} action - The action type (e.g., 'CREATE', 'UPDATE', 'DELETE')
 * @param {string} entityType - The type of entity (e.g., 'hospital', 'document', 'user')
 * @param {string} entityId - The ID of the entity
 * @param {string} entityName - Human-readable name of the entity
 * @param {string} details - Additional details about the action
 */
export async function logAction(user, action, entityType, entityId, entityName, details = null) {
    try {
        const id = uuidv4();
        await query(`
            INSERT INTO audit_logs (id, user_id, user_name, action, entity_type, entity_id, entity_name, details)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            id,
            user?.id || null,
            user?.username || 'System',
            action,
            entityType,
            entityId,
            entityName,
            details
        ]);
    } catch (error) {
        console.error('Failed to log audit action:', error);
        // Don't throw - audit logging should not break the main operation
    }
}

export default { logAction };
