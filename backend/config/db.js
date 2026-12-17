const fs = require('fs');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

let pool;
let dbConnected = false;

const buildSslConfig = () => {
  if (process.env.DB_SSL !== 'true') {
    return undefined;
  }

  const sslConfig = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
  };

  const caEnv = process.env.DB_SSL_CA?.trim();
  if (caEnv) {
    if (caEnv.includes('BEGIN CERTIFICATE')) {
      sslConfig.ca = caEnv.replace(/\\n/g, '\n');
    } else {
      if (!fs.existsSync(caEnv)) {
        throw new Error(`DB_SSL_CA certificate file not found at path: ${caEnv}`);
      }
      sslConfig.ca = fs.readFileSync(caEnv, 'utf8');
    }
  }

  return sslConfig;
};

const initDB = async () => {
  try {
    const required = ['DB_HOST', 'DB_USER', 'DB_NAME'];
    const missing = required.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      throw new Error(`Missing required database environment variables: ${missing.join(', ')}`);
    }

    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME,
      port: Number(process.env.DB_PORT) || 3306,
      ssl: buildSslConfig(),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });

    await pool.query('SELECT 1');
    dbConnected = true;
    console.log(`MySQL Connected to database: ${process.env.DB_NAME}`);

    await createTables();
  } catch (error) {
    dbConnected = false;
    console.error('Database connection failed:', error.message);
    throw error;
  }
};

const createTables = async () => {
  const usersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const resumesTable = `
    CREATE TABLE IF NOT EXISTS resumes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      file_path VARCHAR(500) NOT NULL,
      parsed_text LONGTEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `;

  const analysisTable = `
    CREATE TABLE IF NOT EXISTS analysis (
      id INT AUTO_INCREMENT PRIMARY KEY,
      resume_id INT NOT NULL,
      score INT,
      skills JSON,
      missing_keywords JSON,
      suggestions TEXT,
      job_match_score INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );
  `;

  await pool.query(usersTable);
  await pool.query(resumesTable);
  await pool.query(analysisTable);

  console.log('Tables verified/created successfully.');
};

const getDB = () => pool;
const isDBConnected = () => dbConnected;

module.exports = { initDB, getDB, isDBConnected, buildSslConfig };
