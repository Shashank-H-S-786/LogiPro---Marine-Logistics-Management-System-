const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
  // First connect without specifying database to create it
  const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('Connecting to MySQL...');
    
    // Create database if it doesn't exist
    await connection.promise().query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'logisticsdb'}`);
    console.log('Database created/verified successfully');

    // Close and reconnect with database specified
    connection.end();
    
    const dbConnection = mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'logisticsdb',
      multipleStatements: true
    });
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      // Remove the CREATE DATABASE and USE statements since we already did that
      const cleanSchema = schema.replace(/CREATE DATABASE.*?;/gi, '').replace(/USE.*?;/gi, '');
      
      await dbConnection.promise().query(cleanSchema);
      console.log('Schema executed successfully');
    }

    // Read and execute seed data
    const seedPath = path.join(__dirname, '../database/seed.sql');
    if (fs.existsSync(seedPath)) {
      const seedData = fs.readFileSync(seedPath, 'utf8');
      // Remove the USE statement
      const cleanSeedData = seedData.replace(/USE.*?;/gi, '');
      
      await dbConnection.promise().query(cleanSeedData);
      console.log('Seed data inserted successfully');
    }

    dbConnection.end();
    console.log('Database setup completed!');
  } catch (error) {
    console.error('Database setup failed:', error);
  }
}

setupDatabase();