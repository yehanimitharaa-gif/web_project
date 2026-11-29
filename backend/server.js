const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./database'); 

const app = express();
app.use(express.json());
app.use(cors());


app.use('/api/courses', require('./routes/courseRoutes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 SQL Backend Server running on port ${PORT}`);
});