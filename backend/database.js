const sqlite3 = require('sqlite3').verbose();
const path = require('path');


const dbPath = path.resolve(__dirname, 'database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error opening SQLite database:', err.message);
  } else {
    console.log('✅ Connected to SQLite Database successfully!');
  }
});


db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    name TEXT,
    university TEXT,
    shortName TEXT,
    stream TEXT,
    faculty TEXT,
    duration TEXT,
    medium TEXT,
    jobDemand TEXT,
    intake INTEGER,
    districtCutoffs TEXT,
    overview TEXT,          
    yearContent TEXT,       
    jobMarket TEXT          
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS boardings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    universityNear TEXT,
    price REAL,
    gender TEXT,
    contact TEXT,
    location TEXT
  )`);
});

module.exports = db;