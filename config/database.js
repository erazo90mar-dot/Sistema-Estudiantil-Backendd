// config/database.js - Configuración de PostgreSQL
const { Pool } = require('pg');
require('dotenv').config();

// Crear el pool de conexiones
const pool = new Pool({
  host: process.env.DB_HOST,        // ej: dpg-d4f364re5dus73cb399g-a.oregon-postgres.render.com
  port: process.env.DB_PORT,        // 5432
  database: process.env.DB_NAME,    // sistema_estudiantil
  user: process.env.DB_USER,        // sistema_estudiantil_user
  password: process.env.DB_PASSWORD,// tu contraseña de Render
  ssl: { 
    rejectUnauthorized: false       // importante para Render
  }
});

// Verificar conexión a la base de datos
pool.on('connect', () => {
  console.log('✅ Conectado a la base de datos PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error de conexión a la base de datos:', err);
});

// Función para ejecutar consultas
const query = (text, params) => {
  return pool.query(text, params);
};

// Función para obtener un cliente
const getClient = () => {
  return pool.connect();
};

module.exports = {
  query,
  getClient
};
