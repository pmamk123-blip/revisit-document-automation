import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../models/database.js';
import { logAction } from '../utils/auditLog.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// 병원 목록 조회
router.get('/', async (req, res) => {
    try {
        const { stage, status, search } = req.query;

        let sql = 'SELECT * FROM hospitals WHERE 1=1';
        const params = [];

        if (stage) {
            sql += ' AND adoption_stage = ?';
            params.push(stage);
        }
        if (status) {
            sql += ' AND document_status = ?';
            params.push(status);
        }
        if (search) {
            sql += ' AND name LIKE ?';
            params.push(`%${search}%`);
        }

        sql += ' ORDER BY created_at DESC';

        const hospitals = await query(sql, params);
        res.json(hospitals);
    } catch (error) {
        console.error('Error fetching hospitals:', error);
        res.status(500).json({ error: 'Failed to fetch hospitals' });
    }
});

// 병원 통계 조회
router.get('/stats', async (req, res) => {
    try {
        const getCount = async (sql) => {
            const result = await query(sql);
            return result[0] ? Object.values(result[0])[0] : 0;
        };

        // 이번달 시작일 계산
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 19).replace('T', ' ');

        const stats = {
            total: await getCount('SELECT COUNT(*) as count FROM hospitals'),
            newThisMonth: await getCount(`SELECT COUNT(*) as count FROM hospitals WHERE created_at >= '${monthStart}'`),
            byStage: {
                decision: await getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'decision'"),
                completed: await getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'completed'"),
            },
            byDocumentStatus: {
                none: await getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'none'"),
                partial: await getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'partial'"),
                complete: await getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'complete'"),
            }
        };

        res.json(stats);
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// 병원 상세 조회
router.get('/:id', async (req, res) => {
    try {
        const hospitals = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        const hospital = hospitals[0];

        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        // 해당 병원의 서류 목록도 함께 조회
        const documents = await query('SELECT * FROM documents WHERE hospital_id = ? ORDER BY uploaded_at DESC', [req.params.id]);

        res.json({ ...hospital, documents });
    } catch (error) {
        console.error('Error fetching hospital:', error);
        res.status(500).json({ error: 'Failed to fetch hospital' });
    }
});

// 병원 생성
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { name, cx_manager, opening_status, notes } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Hospital name is required' });
        }

        const id = uuidv4();
        // MySQL DATETIME format: YYYY-MM-DD HH:MM:SS
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

        await query(`
      INSERT INTO hospitals (id, name, cx_manager, opening_status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, name, cx_manager || null, opening_status || 'operating', notes || null, now, now]);

        const hospitals = await query('SELECT * FROM hospitals WHERE id = ?', [id]);

        // 감사 로그 기록 (실제 사용자 정보)
        await logAction(req.user, 'CREATE', 'hospital', id, name, `담당: ${cx_manager || '-'}`);

        res.status(201).json(hospitals[0]);
    } catch (error) {
        console.error('Error creating hospital:', error);
        res.status(500).json({ error: 'Failed to create hospital' });
    }
});

// 병원 수정
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const {
            name, cx_manager, opening_status, adoption_stage,
            kakao_channel_status, document_status, contract_status,
            reminder_date, notes
        } = req.body;

        const hospitals = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        const hospital = hospitals[0];

        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        // 변경된 필드 추적을 위한 배열
        const changes = [];

        // 동적으로 업데이트할 필드만 쿼리에 포함
        const updates = [];
        const params = [];

        const fieldLabels = {
            name: '병원명',
            cx_manager: 'CX 담당자',
            opening_status: '개원 상태',
            adoption_stage: '도입 단계',
            kakao_channel_status: '카카오 채널',
            document_status: '서류 상태',
            contract_status: '계약 상태',
            reminder_date: '리마인더',
            notes: '메모'
        };

        if (name !== undefined && name !== hospital.name) {
            updates.push('name = ?');
            params.push(name);
            changes.push(`${fieldLabels.name}: ${hospital.name} → ${name}`);
        }
        if (cx_manager !== undefined && cx_manager !== hospital.cx_manager) {
            updates.push('cx_manager = ?');
            params.push(cx_manager);
            changes.push(`${fieldLabels.cx_manager}: ${hospital.cx_manager || '-'} → ${cx_manager || '-'}`);
        }
        if (opening_status !== undefined && opening_status !== hospital.opening_status) {
            updates.push('opening_status = ?');
            params.push(opening_status);
            changes.push(`${fieldLabels.opening_status}: ${hospital.opening_status} → ${opening_status}`);
        }
        if (adoption_stage !== undefined && adoption_stage !== hospital.adoption_stage) {
            updates.push('adoption_stage = ?');
            params.push(adoption_stage);
            changes.push(`${fieldLabels.adoption_stage}: ${hospital.adoption_stage} → ${adoption_stage}`);
        }
        if (kakao_channel_status !== undefined && kakao_channel_status !== hospital.kakao_channel_status) {
            updates.push('kakao_channel_status = ?');
            params.push(kakao_channel_status);
            changes.push(`${fieldLabels.kakao_channel_status}: ${hospital.kakao_channel_status} → ${kakao_channel_status}`);
        }
        if (document_status !== undefined && document_status !== hospital.document_status) {
            updates.push('document_status = ?');
            params.push(document_status);
            changes.push(`${fieldLabels.document_status}: ${hospital.document_status} → ${document_status}`);
        }
        if (contract_status !== undefined && contract_status !== hospital.contract_status) {
            updates.push('contract_status = ?');
            params.push(contract_status);
            changes.push(`${fieldLabels.contract_status}: ${hospital.contract_status} → ${contract_status}`);
        }
        if (reminder_date !== undefined && reminder_date !== hospital.reminder_date) {
            updates.push('reminder_date = ?');
            params.push(reminder_date);
            changes.push(`${fieldLabels.reminder_date}: ${hospital.reminder_date || '-'} → ${reminder_date || '-'}`);
        }
        if (notes !== undefined && notes !== hospital.notes) {
            updates.push('notes = ?');
            params.push(notes);
            // 메모는 변경 내용이 길 수 있으므로 간략하게 표시
            changes.push(`${fieldLabels.notes} 변경`);
        }

        // 변경사항이 없으면 바로 반환
        if (updates.length === 0) {
            return res.json(hospital);
        }

        // 항상 updated_at 업데이트
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        updates.push('updated_at = ?');
        params.push(now);

        // id 추가
        params.push(req.params.id);

        const sql = `UPDATE hospitals SET ${updates.join(', ')} WHERE id = ?`;
        await query(sql, params);

        // 운영 로그 기록
        if (changes.length > 0) {
            await logAction(req.user, 'UPDATE', 'hospital', req.params.id, hospital.name, changes.join(', '));
        }

        const updated = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        res.json(updated[0]);
    } catch (error) {
        console.error('Error updating hospital:', error);
        res.status(500).json({ error: 'Failed to update hospital' });
    }
});

// 병원 삭제
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const hospitals = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        if (!hospitals[0]) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        const hospitalName = hospitals[0].name;

        // 관련 서류도 함께 삭제 (MySQL Cascade가 설정되어 있으면 필요 없지만, 명시적으로 유지)
        await query('DELETE FROM documents WHERE hospital_id = ?', [req.params.id]);
        await query('DELETE FROM hospitals WHERE id = ?', [req.params.id]);

        // 감사 로그 기록 (실제 사용자 정보)
        await logAction(req.user, 'DELETE', 'hospital', req.params.id, hospitalName, null);

        res.json({ message: 'Hospital deleted successfully' });
    } catch (error) {
        console.error('Error deleting hospital:', error);
        res.status(500).json({ error: 'Failed to delete hospital' });
    }
});

// 리마인더 설정/해제
router.put('/:id/reminder', async (req, res) => {
    try {
        const { reminder_date } = req.body;

        const hospitals = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        if (!hospitals[0]) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await query('UPDATE hospitals SET reminder_date = ?, updated_at = ? WHERE id = ?',
            [reminder_date || null, now, req.params.id]);

        const updated = await query('SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        res.json(updated[0]);
    } catch (error) {
        console.error('Error setting reminder:', error);
        res.status(500).json({ error: 'Failed to set reminder' });
    }
});

// 오늘의 리마인더 목록
router.get('/reminders/today', async (req, res) => {
    try {
        const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
        const hospitals = await query(
            'SELECT * FROM hospitals WHERE reminder_date = ? ORDER BY name ASC',
            [today]
        );
        res.json(hospitals);
    } catch (error) {
        console.error('Error fetching today reminders:', error);
        res.status(500).json({ error: 'Failed to fetch reminders' });
    }
});

// 예정된 리마인더 목록 (오늘 포함 향후 7일)
router.get('/reminders/upcoming', async (req, res) => {
    try {
        const today = new Date();
        const weekLater = new Date(today);
        weekLater.setDate(weekLater.getDate() + 7);

        const todayStr = today.toISOString().slice(0, 10);
        const weekLaterStr = weekLater.toISOString().slice(0, 10);

        const hospitals = await query(
            'SELECT * FROM hospitals WHERE reminder_date >= ? AND reminder_date <= ? ORDER BY reminder_date ASC, name ASC',
            [todayStr, weekLaterStr]
        );
        res.json(hospitals);
    } catch (error) {
        console.error('Error fetching upcoming reminders:', error);
        res.status(500).json({ error: 'Failed to fetch reminders' });
    }
});

// 서류 미제출 경과 병원 (기본 7일 이상, days 파라미터로 조절 가능)
router.get('/overdue/documents', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        const cutoffDateStr = cutoffDate.toISOString().slice(0, 19).replace('T', ' ');

        // 서류 미제출(none) 또는 일부 제출(partial) 상태이고 지정 일수 이상 경과한 병원
        const hospitals = await query(
            `SELECT *, 
             CAST((julianday('now') - julianday(created_at)) AS INTEGER) as days_elapsed
             FROM hospitals 
             WHERE document_status IN ('none', 'partial') 
             AND created_at <= ?
             ORDER BY created_at ASC`,
            [cutoffDateStr]
        );
        res.json(hospitals);
    } catch (error) {
        console.error('Error fetching overdue hospitals:', error);
        res.status(500).json({ error: 'Failed to fetch overdue hospitals' });
    }
});

export default router;
