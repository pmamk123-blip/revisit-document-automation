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

// 서류 타입별 폴더명 매핑
const typeToFolder = {
    business_registration: '01_사업자등록증',
    telecom_certificate: '02_통신서비스이용증명원',
    contract: '03_계약서'
};

// 서류 타입별 한글명
const typeToKorean = {
    business_registration: '사업자등록증',
    telecom_certificate: '통신서비스이용증명원',
    contract: '계약서'
};

// Helper functions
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

// Multer 설정
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const hospitalId = req.params.hospitalId;
        const docType = req.body.type || 'business_registration';
        const folderName = typeToFolder[docType] || '00_기타';

        const uploadPath = path.join(uploadsDir, hospitalId, folderName);

        // 폴더가 없으면 생성
        fs.mkdirSync(uploadPath, { recursive: true });

        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const docType = req.body.type || 'business_registration';
        const koreanName = typeToKorean[docType] || '기타';
        const date = new Date().toISOString().split('T')[0];
        const ext = path.extname(file.originalname);

        cb(null, `${date}_${koreanName}${ext}`);
    }
});

// 파일 필터 (PDF, JPG만 허용)
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('PDF, JPG, PNG 파일만 업로드 가능합니다.'), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 서류 업로드
router.post('/upload/:hospitalId', upload.single('file'), async (req, res) => {
    try {
        const db = await getDatabase();
        const { hospitalId } = req.params;
        const { type, is_within_3months } = req.body;

        // 병원 존재 확인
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
      INSERT INTO documents (id, hospital_id, type, file_path, original_name, is_within_3months, uploaded_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, hospitalId, type, relativePath, req.file.originalname, is_within_3months ? 1 : 0, now]);

        // 서류 상태 업데이트
        await updateDocumentStatus(hospitalId);

        saveDatabase();

        const document = queryOne(db, 'SELECT * FROM documents WHERE id = ?', [id]);
        res.status(201).json(document);
    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ error: 'Failed to upload document' });
    }
});

// 병원별 서류 조회
router.get('/:hospitalId', async (req, res) => {
    try {
        const db = await getDatabase();
        const documents = queryAll(db, 'SELECT * FROM documents WHERE hospital_id = ? ORDER BY uploaded_at DESC', [req.params.hospitalId]);
        res.json(documents);
    } catch (error) {
        console.error('Error fetching documents:', error);
        res.status(500).json({ error: 'Failed to fetch documents' });
    }
});

// 파일 다운로드
router.get('/file/:docId', async (req, res) => {
    try {
        const db = await getDatabase();
        const document = queryOne(db, 'SELECT * FROM documents WHERE id = ?', [req.params.docId]);

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        const filePath = path.join(uploadsDir, document.file_path);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found' });
        }

        // 병원 정보 조회하여 파일명 생성
        const hospital = queryOne(db, 'SELECT name FROM hospitals WHERE id = ?', [document.hospital_id]);
        const hospitalName = hospital?.name || '병원';
        const docTypeName = typeToKorean[document.type] || '서류';
        const ext = path.extname(document.file_path);
        const downloadName = `${hospitalName}(${docTypeName})${ext}`;

        res.download(filePath, downloadName);
    } catch (error) {
        console.error('Error downloading document:', error);
        res.status(500).json({ error: 'Failed to download document' });
    }
});

// 서류 삭제
router.delete('/:docId', async (req, res) => {
    try {
        const db = await getDatabase();
        const document = queryOne(db, 'SELECT * FROM documents WHERE id = ?', [req.params.docId]);

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        // 파일 삭제
        const filePath = path.join(uploadsDir, document.file_path);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        // DB에서 삭제
        db.run('DELETE FROM documents WHERE id = ?', [req.params.docId]);

        // 서류 상태 업데이트
        await updateDocumentStatus(document.hospital_id);

        saveDatabase();

        res.json({ message: 'Document deleted successfully' });
    } catch (error) {
        console.error('Error deleting document:', error);
        res.status(500).json({ error: 'Failed to delete document' });
    }
});

// 서류 상태 자동 업데이트 함수
async function updateDocumentStatus(hospitalId) {
    const db = await getDatabase();
    const documents = queryAll(db, 'SELECT type FROM documents WHERE hospital_id = ?', [hospitalId]);

    const types = documents.map(d => d.type);
    const hasBusinessReg = types.includes('business_registration');
    const hasTelecom = types.includes('telecom_certificate');

    let status = 'none';
    if (hasBusinessReg && hasTelecom) {
        status = 'complete';
    } else if (hasBusinessReg || hasTelecom) {
        status = 'partial';
    }

    // 서류 완료 시 도입 단계도 업데이트
    let adoptionStage = null;
    if (status === 'complete') {
        adoptionStage = 'completed';
    }
    // Partial status no longer triggers 'collecting' stage update
    // else if (status === 'partial') {
    //    adoptionStage = 'collecting';
    // }

    const now = new Date().toISOString();

    if (adoptionStage) {
        db.run('UPDATE hospitals SET document_status = ?, adoption_stage = ?, updated_at = ? WHERE id = ?',
            [status, adoptionStage, now, hospitalId]);
    } else {
        db.run('UPDATE hospitals SET document_status = ?, updated_at = ? WHERE id = ?',
            [status, now, hospitalId]);
    }
}

export default router;
