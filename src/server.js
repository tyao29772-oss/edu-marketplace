require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Route topilmadi' }));

// Umumiy xatolik ushlagich
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Kutilmagan server xatoligi' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Auth API ${PORT}-portda ishga tushdi`);
});
