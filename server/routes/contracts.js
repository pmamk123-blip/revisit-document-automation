import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';
import { getDatabase, saveDatabase } from '../models/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// 업로드 폴더 경로
const uploadsDir = path.join(__dirname, '..', 'uploads');

// Helper functions
function rowToObject(columns, values) {
    const obj = {};
    columns.forEach((col, i) => {
        obj[col] = values[i];
    });
    return obj;
}

function queryOne(db, sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const columns = stmt.getColumnNames();
    let result = null;
    if (stmt.step()) {
        result = rowToObject(columns, stmt.get());
    }
    stmt.free();
    return result;
}

// Multer 설정 (계약서용)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const hospitalId = req.params.hospitalId;
        const uploadPath = path.join(uploadsDir, hospitalId, '03_계약서');

        fs.mkdirSync(uploadPath, { recursive: true });
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const date = new Date().toISOString().split('T')[0];
        const ext = path.extname(file.originalname);
        cb(null, `${date}_계약서${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }
});

// 계약 상태 변경
router.put('/:hospitalId', async (req, res) => {
    try {
        const db = await getDatabase();
        const { hospitalId } = req.params;
        const { contract_status } = req.body;

        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [hospitalId]);
        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        const validStatuses = ['not_sent', 'sent', 'signed'];
        if (!validStatuses.includes(contract_status)) {
            return res.status(400).json({ error: 'Invalid contract status' });
        }

        // 계약 진행 중 상태로 도입 단계 변경
        let adoptionStage = hospital.adoption_stage;
        if (contract_status === 'sent' || contract_status === 'signed') {
            adoptionStage = 'contracting';
        }

        const now = new Date().toISOString();

        db.run(`
      UPDATE hospitals SET 
        contract_status = ?, 
        adoption_stage = ?,
        updated_at = ?
      WHERE id = ?
    `, [contract_status, adoptionStage, now, hospitalId]);

        saveDatabase();

        const updated = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [hospitalId]);
        res.json(updated);
    } catch (error) {
        console.error('Error updating contract status:', error);
        res.status(500).json({ error: 'Failed to update contract status' });
    }
});

// 계약서 업로드
router.post('/:hospitalId/upload', upload.single('file'), async (req, res) => {
    try {
        const db = await getDatabase();
        const { hospitalId } = req.params;

        const hospital = queryOne(db, 'SELECT * FROM hospitals WHERE id = ?', [hospitalId]);
        if (!hospital) {
            return res.status(404).json({ error: 'Hospital not found' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const id = uuidv4();
        const relativePath = path.relative(uploadsDir, req.file.path);
        const now = new Date().toISOString();

        db.run(`
      INSERT INTO documents (id, hospital_id, type, file_path, original_name, uploaded_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [id, hospitalId, 'contract', relativePath, req.file.originalname, now]);

        saveDatabase();

        const document = queryOne(db, 'SELECT * FROM documents WHERE id = ?', [id]);
        res.status(201).json(document);
    } catch (error) {
        console.error('Error uploading contract:', error);
        res.status(500).json({ error: 'Failed to upload contract' });
    }
});

export default router;
