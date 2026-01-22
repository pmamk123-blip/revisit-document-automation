import express from 'express';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../models/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { logAction } from '../utils/auditLog.js';

const router = express.Router();

// Middleware to check if user is Master
const requireMaster = (req, res, next) => {
    if (req.user && req.user.role === 'master') {
        next();
    } else {
        res.status(403).json({ error: 'Access denied. Master role required.' });
    }
};

// List all users (Master only)
router.get('/', authenticateToken, requireMaster, async (req, res) => {
    try {
        const users = await query('SELECT id, username, name, role, created_at FROM users ORDER BY created_at DESC');
        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Create new user (Master only)
router.post('/', authenticateToken, requireMaster, async (req, res) => {
    try {
        const { username, password, name, role } = req.body;

        if (!username || !password || !name) {
            return res.status(400).json({ error: 'Username, password, and name are required' });
        }

        // Check if username exists
        const existing = await query('SELECT id FROM users WHERE username = ?', [username]);
        if (existing.length > 0) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const id = uuidv4();

        await query(`
            INSERT INTO users (id, username, password, name, role)
            VALUES (?, ?, ?, ?, ?)
        `, [id, username, hashedPassword, name, role || 'admin']);

        const newUser = { id, username, name, role: role || 'admin' };

        // 운영 로그 기록
        await logAction(req.user, 'CREATE', 'user', id, name, `아이디: ${username}, 권한: ${role || 'admin'}`);

        res.status(201).json(newUser);
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// Delete user (Master only)
router.delete('/:id', authenticateToken, requireMaster, async (req, res) => {
    try {
        // Prevent deleting self
        if (req.params.id === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        // 삭제할 사용자 정보 조회
        const users = await query('SELECT username, name, role FROM users WHERE id = ?', [req.params.id]);
        const targetUser = users[0];

        await query('DELETE FROM users WHERE id = ?', [req.params.id]);

        // 운영 로그 기록
        if (targetUser) {
            const roleLabel = targetUser.role === 'master' ? '마스터' : '관리자';
            await logAction(req.user, 'DELETE', 'user', req.params.id, '', `아이디: ${targetUser.username}, 권한: ${roleLabel}`);
        }

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// Change Password (Any authenticated user can change their own password)
router.put('/me/password', authenticateToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        const users = await query('SELECT * FROM users WHERE id = ?', [req.user.id]);
        const user = users[0];

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const validPassword = await bcrypt.compare(currentPassword, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Incorrect current password' });
        }

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, req.user.id]);

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({ error: 'Failed to update password' });
    }
});

// Reset User Password (Master only)
router.put('/:id/reset-password', authenticateToken, requireMaster, async (req, res) => {
    try {
        const { newPassword } = req.body;
        if (!newPassword) {
            return res.status(400).json({ error: 'New password is required' });
        }

        // 대상 사용자 정보 조회
        const users = await query('SELECT username, name FROM users WHERE id = ?', [req.params.id]);
        const targetUser = users[0];

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, req.params.id]);

        // 운영 로그 기록
        if (targetUser) {
            await logAction(req.user, 'UPDATE', 'user', req.params.id, targetUser.name, `비밀번호 초기화`);
        }

        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

export default router;
