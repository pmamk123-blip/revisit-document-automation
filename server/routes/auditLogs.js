import express from 'express';
import { query } from '../models/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Middleware to check if user is Master
const requireMaster = (req, res, next) => {
    if (req.user && req.user.role === 'master') {
        next();
    } else {
        res.status(403).json({ error: 'Access denied. Master role required.' });
    }
};

// Get audit logs (Master only)
router.get('/', authenticateToken, requireMaster, async (req, res) => {
    try {
        const { limit = 50, offset = 0, entity_type, action } = req.query;

        let sql = 'SELECT * FROM audit_logs WHERE 1=1';
        const params = [];

        if (entity_type) {
            sql += ' AND entity_type = ?';
            params.push(entity_type);
        }
        if (action) {
            sql += ' AND action = ?';
            params.push(action);
        }

        sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const logs = await query(sql, params);
        res.json(logs);
    } catch (error) {
        console.error('Error fetching audit logs:', error);
        res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
});

// Delete all audit logs (Master only)
router.delete('/all', authenticateToken, requireMaster, async (req, res) => {
    try {
        await query('DELETE FROM audit_logs');
        res.json({ message: 'All audit logs deleted successfully' });
    } catch (error) {
        console.error('Error deleting audit logs:', error);
        res.status(500).json({ error: 'Failed to delete audit logs' });
    }
});

export default router;
