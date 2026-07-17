import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDatabase from './config/db.js';
import { seedInitialAdmin } from './services/adminSeed.js';

const port = process.env.PORT || 5000;

await connectDatabase();
await seedInitialAdmin();

app.listen(port, () => {
  console.log(`TripNest AI API running on port ${port}`);
});
