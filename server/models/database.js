import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'revisit',
  port: parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function for queries
export async function query(sql, params = []) {
  const [results] = await pool.execute(sql, params);
  return results;
}

// Get connection from pool (for transactions)
export async function getConnection() {
  return await pool.getConnection();
}

export async function initDatabase() {
  const connection = await pool.getConnection();

  try {
    // Users table
    await connection.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(36) PRIMARY KEY,
                username VARCHAR(100) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                name VARCHAR(100) NOT NULL,
                role VARCHAR(20) DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

    // Check if master account exists
    const [masters] = await connection.execute('SELECT * FROM users WHERE role = ?', ['master']);

    // Create default master account if none exists
    if (masters.length === 0) {
      const hashedPassword = await bcrypt.hash('master123!', 10);
      const masterId = uuidv4();
      await connection.execute(`
                INSERT INTO users (id, username, password, name, role)
                VALUES (?, ?, ?, ?, ?)
            `, [masterId, 'master', hashedPassword, 'Master Admin', 'master']);
      console.log('👑 Default Master Account Created: ID=master, PW=master123!');
    }

    // Hospitals table
    await connection.execute(`
            CREATE TABLE IF NOT EXISTS hospitals (
                id VARCHAR(36) PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                cx_manager VARCHAR(100),
                opening_status VARCHAR(50) DEFAULT 'operating',
                adoption_stage VARCHAR(50) DEFAULT 'decision',
                kakao_channel_status VARCHAR(100),
                document_status VARCHAR(50) DEFAULT 'none',
                contract_status VARCHAR(50) DEFAULT 'not_sent',
                reminder_date DATE,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

    // Documents table
    await connection.execute(`
            CREATE TABLE IF NOT EXISTS documents (
                id VARCHAR(36) PRIMARY KEY,
                hospital_id VARCHAR(36) NOT NULL,
                type VARCHAR(50) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                original_name VARCHAR(255) NOT NULL,
                is_within_3months TINYINT(1) DEFAULT 0,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

    // Audit Logs table
    await connection.execute(`
            CREATE TABLE IF NOT EXISTS audit_logs (
                id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36),
                user_name VARCHAR(100),
                action VARCHAR(50) NOT NULL,
                entity_type VARCHAR(50),
                entity_id VARCHAR(36),
                entity_name VARCHAR(200),
                details TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);

    console.log('📦 Database initialized successfully (MySQL)');
  } finally {
    connection.release();
  }
}

export default pool;
