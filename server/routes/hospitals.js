import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase, saveDatabase } from '../models/database.js';

const router = express.Router();

// Helper: Convert row to object
function rowToObject(columns, values) {
    const obj = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

function queryAll(db, sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    const columns = stmt.getColumnNames();
    while (stmt.step()) {
        results.push(rowToObject(columns, stmt.get()));
    }
    stmt.free();
    return results;
}

function queryOne(db, sql, params = []) {
    const results = queryAll(db, sql, params);
    return results[0] || null;
}

// 병원 목록 조회
router.get('/', async (req, res) => {
    try {
        const db = await getDatabase();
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

        const hospitals = queryAll(db, sql, params);
        res.json(hospitals);
    } catch (error) {
        console.error('Error fetching hospitals:', error);
        res.status(500).json({ error: 'Failed to fetch hospitals' });
    }
});

// 병원 통계 조회
router.get('/stats', async (req, res) => {
    try {
        const db = await getDatabase();

        const getCount = (sql) => {
            const result = queryOne(db, sql);
            return result ? Object.values(result)[0] : 0;
        };

        const stats = {
            total: getCount('SELECT COUNT(*) as count FROM hospitals'),
            byStage: {
                decision: getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'decision'"),
                collecting: getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'collecting'"),
                completed: getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'completed'"),
                contracting: getCount("SELECT COUNT(*) as count FROM hospitals WHERE adoption_stage = 'contracting'"),
            },
            byDocumentStatus: {
                none: getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'none'"),
                partial: getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'partial'"),
                complete: getCount("SELECT COUNT(*) as count FROM hospitals WHERE document_status = 'complete'"),
            },
            byContractStatus: {
                not_sent: getCount("SELECT COUNT(*) as count FROM hospitals WHERE contract_status = 'not_sent'"),
                sent: getCount("SELECT COUNT(*) as count FROM hospitals WHERE contract_status = 'sent'"),
                signed: getCount("SELECT COUNT(*) as count FROM hospitals WHERE contract_status = 'signed'"),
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
        const db = await getDatabase();
        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [req.params.id]);

        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        // 해당 병원의 서류 목록도 함께 조회
        const documents = queryAll(db, 'SELECT * FROM documents WHERE hospital_id = ? ORDER BY uploaded_at DESC', [req.params.id]);

        res.json({ ...hospital, documents });
    } catch (error) {
        console.error('Error fetching hospital:', error);
        res.status(500).json({ error: 'Failed to fetch hospital' });
    }
});

// 병원 생성
router.post('/', async (req, res) => {
    try {
        const db = await getDatabase();
        const { name, cx_manager, opening_status, notes } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Hospital name is required' });
        }

        const id = uuidv4();
        const now = new Date().toISOString();

        db.run(`
      INSERT INTO hospitals (id, name, cx_manager, opening_status, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, name, cx_manager || null, opening_status || 'operating', notes || null, now, now]);

        saveDatabase();

        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [id]);
        res.status(201).json(hospital);
    } catch (error) {
        console.error('Error creating hospital:', error);
        res.status(500).json({ error: 'Failed to create hospital' });
    }
});

// 병원 수정
router.put('/:id', async (req, res) => {
    try {
        const db = await getDatabase();
        const {
            name, cx_manager, opening_status, adoption_stage,
            kakao_channel_status, document_status, contract_status,
            reminder_date, notes
        } = req.body;

        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        // 동적으로 업데이트할 필드만 쿼리에 포함
        const updates = [];
        const params = [];

        if (name !== undefined) {
            updates.push('name = ?');
            params.push(name);
        }
        if (cx_manager !== undefined) {
            updates.push('cx_manager = ?');
            params.push(cx_manager);
        }
        if (opening_status !== undefined) {
            updates.push('opening_status = ?');
            params.push(opening_status);
        }
        if (adoption_stage !== undefined) {
            updates.push('adoption_stage = ?');
            params.push(adoption_stage);
        }
        if (kakao_channel_status !== undefined) {
            updates.push('kakao_channel_status = ?');
            params.push(kakao_channel_status);
        }
        if (document_status !== undefined) {
            updates.push('document_status = ?');
            params.push(document_status);
        }
        if (contract_status !== undefined) {
            updates.push('contract_status = ?');
            params.push(contract_status);
        }
        if (reminder_date !== undefined) {
            updates.push('reminder_date = ?');
            params.push(reminder_date);
        }
        if (notes !== undefined) {
            updates.push('notes = ?');
            params.push(notes);
        }

        // 항상 updated_at 업데이트
        const now = new Date().toISOString();
        updates.push('updated_at = ?');
        params.push(now);

        // id 추가
        params.push(req.params.id);

        const sql = `UPDATE hospitals SET ${updates.join(', ')} WHERE id = ?`;
        db.run(sql, params);

        saveDatabase();

        const updated = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        res.json(updated);
    } catch (error) {
        console.error('Error updating hospital:', error);
        res.status(500).json({ error: 'Failed to update hospital' });
    }
});

// 병원 삭제
router.delete('/:id', async (req, res) => {
    try {
        const db = await getDatabase();

        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [req.params.id]);
        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        // 관련 서류도 함께 삭제
        db.run('DELETE FROM documents WHERE hospital_id = ?', [req.params.id]);
        db.run('DELETE FROM hospitals WHERE id = ?', [req.params.id]);

        saveDatabase();

        res.json({ message: 'Hospital deleted successfully' });
    } catch (error) {
        console.error('Error deleting hospital:', error);
        res.status(500).json({ error: 'Failed to delete hospital' });
    }
});

export default router;
