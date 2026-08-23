# Education Marketplace — Arxitektura & System Design

## 📊 Tizim Arxitekturasi

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (Web/Mobile)                         │
│              (React / Vue / React Native / Flutter)              │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ↓ (HTTP/HTTPS)
┌─────────────────────────────────────────────────────────────────┐
│                    Express.js API Server                         │
│                    (/api/auth, /api/teachers,                    │
│                     /api/bookings, /api/payments ...)            │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Routes (public + authenticated)                           │   │
│  │ ├── /api/auth        (register, login, refresh, me)      │   │
│  │ ├── /api/teachers    (CRUD, subjects, availability)      │   │
│  │ ├── /api/bookings    (create, status, review, cancel)    │   │
│  │ ├── /api/subjects    (list, search)                      │   │
│  │ └── /api/payments    (Click, Payme webhooks)             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Middleware (Auth, Validators, Error Handling)            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Controllers (Business Logic)                             │   │
│  │ ├── authController (register, login, JWT)               │   │
│  │ ├── teacherController (profile, CRUD)                   │   │
│  │ ├── bookingController (booking lifecycle)               │   │
│  │ ├── subjectController (fan katalogi)                    │   │
│  │ └── paymentController (Click/Payme)                     │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────┬──────────────────────────────────────┘
                           │
                           ↓ (TCP 5432)
┌─────────────────────────────────────────────────────────────────┐
│                PostgreSQL Database                               │
│ ┌──────────────────────────────────────────────────────────┐   │
│ │ Tables: users, teacher_profiles, bookings, payments,     │   │
│ │         subjects, reviews, refresh_tokens, otp_codes     │   │
│ └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘

                    ⚡ External Services ⚡
          ┌──────────────────────────────────────┐
          │  Click Payment Gateway                │
          │  Payme Payment Gateway                │
          │  (SMS/Email Providers — future)       │
          │  (Video Call — Agora/Twilio future)   │
          └──────────────────────────────────────┘
```

---

## 📁 Papka Strukturasi

```
edu-marketplace/
├── sql/
│   └── schema.sql              # PostgreSQL DDL
├── src/
│   ├── config/
│   │   └── db.js               # PostgreSQL Pool
│   ├── controllers/
│   │   ├── authController.js   # Auth logic
│   │   ├── teacherController.js  # Teacher CRUD
│   │   ├── bookingController.js  # Booking logic
│   │   ├── subjectController.js  # Subject search
│   │   └── paymentController.js  # Payment webhooks
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── teacherRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── subjectRoutes.js
│   │   └── paymentRoutes.js
│   ├── middleware/
│   │   ├── auth.js             # JWT middleware
│   │   └── validators.js       # Input validation
│   ├── utils/
│   │   └── token.js            # JWT utilities
│   └── server.js               # Express app
├── package.json
├── .env.example
├── README.md
└── ARCHITECTURE.md
```

---

## 🔐 Authentication Flow

```
1️⃣ REGISTER
   User → POST /api/auth/register
   ├─ Hash password (bcrypt)
   ├─ Create user in DB
   ├─ If teacher: create teacher_profiles
   └─ Return accessToken + refreshToken

2️⃣ LOGIN
   User → POST /api/auth/login
   ├─ Find user by phone
   ├─ Compare password (bcrypt)
   ├─ Generate JWT tokens
   ├─ Store refresh token hash in DB
   └─ Return accessToken + refreshToken

3️⃣ AUTHENTICATED REQUESTS
   User → GET /api/auth/me (with Bearer accessToken)
   ├─ Middleware: verify JWT signature
   ├─ Extract user.id & user.role
   ├─ Attach req.user = {id, role}
   └─ Call controller

4️⃣ TOKEN REFRESH (15 min expires)
   User → POST /api/auth/refresh (with refreshToken)
   ├─ Verify refreshToken signature
   ├─ Check if token in DB (not revoked)
   ├─ Revoke old token (rotation)
   ├─ Issue new accessToken + refreshToken
   └─ Return new tokens

5️⃣ LOGOUT
   User → POST /api/auth/logout (with refreshToken)
   └─ Mark refreshToken as revoked in DB
```

---

## 🎓 Teacher Profile Lifecycle

```
USER CREATED          PROFILE UPDATED              VERIFIED
(pending_verification) ─────────────────────────→ (verified)
       │
       ├─ user.status = 'pending_verification'
       ├─ teacher_profiles created (empty)
       └─ admin must verify later
            │
            ├─ Upload diploma/cert
            ├─ Add bio, experience
            ├─ Add subjects
            ├─ Set price_per_hour
            ├─ Add availability slots
            └─ Admin approves → verification_status = 'verified'

REJECTION FLOW:
   pending ──→ rejected (admin rejects)
         └─ teacher notified, can re-apply
```

---

## 📅 Booking Lifecycle

```
STUDENT CREATES BOOKING
   POST /api/bookings
   ├─ Validate teacher (verified status)
   ├─ Validate price
   ├─ Check scheduled_at (future + 30 min min)
   ├─ Calculate commission (15%)
   └─ Create booking (status='pending')

         ↓ (to'lov qilinmaguncha pending)

PAYMENT PROCESSING
   Click/Payme webhook → /api/payments/click/complete
   ├─ Verify payment signature
   ├─ Update payment.status = 'paid'
   └─ Update booking.status = 'confirmed'

         ↓

TEACHER CONFIRMS (optional, some systems auto-confirm)
   PATCH /api/bookings/:id/confirm
   └─ status = 'confirmed'

         ↓ (at time of lesson)

TEACHER COMPLETES LESSON
   PATCH /api/bookings/:id/complete
   ├─ Check scheduled_at is in past
   ├─ status = 'completed'
   └─ Increment teacher.total_lessons_completed

         ↓

STUDENT REVIEWS (optional)
   POST /api/bookings/:id/review
   ├─ Rating: 1-5
   ├─ Comment: optional
   └─ Update teacher.rating_avg (recalculate)

CANCELLATION (2 hours before):
   PATCH /api/bookings/:id/cancel
   ├─ Check 2-hour window
   ├─ status = 'cancelled'
   └─ Refund payment (if paid)

NO-SHOW (teacher didn't appear):
   PATCH /api/bookings/:id/no-show
   ├─ status = 'no_show'
   └─ Possible penalty on teacher rating
```

---

## 💰 Payment Integration

### Click Payment Gateway

**Flow:**
```
1. Frontend → Click UI (URL)
2. User enters card details
3. Click verifies → POST /api/payments/click/prepare
4. Our API validates + returns response
5. If OK → User confirms → Click POST /api/payments/click/complete
6. Booking status updated to 'confirmed'
```

**Security:**
```
Signature = MD5(
  click_trans_id +
  MERCHANT_USER_ID +
  merchant_trans_id +
  amount +
  action +
  MERCHANT_KEY
)
```

### Payme Payment Gateway

**JSON-RPC 2.0 API:**
```
Method: CheckPerformTransaction
   ├─ Check if amount is correct
   └─ Return allow: true/false

Method: CreateTransaction
   ├─ Initialize transaction
   └─ Return transaction ID

Method: PerformTransaction
   ├─ Finalize payment
   ├─ Update payment.status = 'paid'
   └─ Update booking.status = 'confirmed'

Method: CancelTransaction
   ├─ Refund payment
   └─ Update booking status
```

**Auth:**
```
Authorization: Basic BASE64(PAYME_API_KEY:password)
```

---

## 🔑 Rollar va Ruxsat

```
STUDENT:
  ✓ Register, Login
  ✓ View teacher profiles, search
  ✓ Create bookings
  ✓ Cancel booking (2 hours before)
  ✓ Leave reviews
  ✗ Cannot confirm/complete bookings

TEACHER:
  ✓ Register, Login
  ✓ Update own profile
  ✓ Add subjects + availability
  ✓ Confirm bookings
  ✓ Mark lesson complete
  ✓ Mark no-show
  ✗ Cannot book lessons
  ✗ Cannot review (student reviews them)

ADMIN (future):
  ✓ All CRUD operations
  ✓ Verify teachers
  ✓ Resolve disputes
  ✓ View analytics
```

---

## 🗄️ Database Schema Highlights

### USERS Table
- `id` (UUID) — primary key
- `role` (ENUM) — 'student', 'teacher', 'admin'
- `status` (ENUM) — 'active', 'blocked', 'pending_verification'
- `password_hash` — bcrypt hash
- `created_at`, `updated_at`

### TEACHER_PROFILES
- `user_id` (FK) — one-to-one with users
- `verification_status` — 'unverified', 'pending', 'verified', 'rejected'
- `price_per_hour` — Numeric(10,2)
- `rating_avg`, `rating_count` — Dynamic calculation

### BOOKINGS
- `student_id`, `teacher_id` (FKs)
- `status` — 'pending', 'confirmed', 'completed', 'cancelled', 'no_show'
- `scheduled_at` — TIMESTAMPTZ
- `price_amount` — tunga asosida hisoblangan
- `commission_pct` — 15% default

### PAYMENTS
- `booking_id` (FK)
- `provider` — 'click', 'payme', 'cash'
- `status` — 'pending', 'paid', 'refunded', 'failed'
- `provider_tx_id` — Click/Payme transaction ID

### REVIEWS
- `booking_id` (UNIQUE FK) — faqat 1 review per booking
- `rating` — 1-5
- `comment` — optional

### REFRESH_TOKENS
- `user_id` (FK)
- `token_hash` — SHA256 hash
- `revoked_at` — logout/rotation uchun
- `expires_at`

---

## ⚡ Performance Tips

1. **Indexes**: Barcha foreign key va search fields'ni index qil
   ```sql
   CREATE INDEX idx_bookings_teacher ON bookings(teacher_id);
   CREATE INDEX idx_teacher_profiles_rating ON teacher_profiles(rating_avg DESC);
   ```

2. **Pagination**: Har `GET` list endpointda page/limit
   ```js
   const offset = (page - 1) * limit;
   query += ` LIMIT $n OFFSET $m`;
   ```

3. **JWT Storage**: Refresh tokenlarni ALWAYS hash'lay saqla
   ```js
   const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
   ```

4. **Rate Limiting**: Brute-force himoyasi (15 min, max 10 urinish)
   ```js
   const authLimiter = rateLimit({windowMs: 15*60*1000, max: 10});
   ```

5. **CORS**: Frontend URL'larni whitelist qil
   ```js
   app.use(cors({origin: ['https://example.com']}));
   ```

---

## 🚀 Keyingi Qadamlar (Roadmap)

- [ ] Admin Panel (teacher verification, analytics)
- [ ] Video Call Integration (Agora/Twilio)
- [ ] SMS/Email Notifications
- [ ] Real-time Chat (Socket.io)
- [ ] Admin Dashboard (revenue, active users)
- [ ] Student group bookings
- [ ] Rating system improvements (fraud detection)
- [ ] Mobile app (React Native/Flutter)
- [ ] Advanced search filters
- [ ] Teacher recommendation algorithm

---

## 🛡️ Security Checklist

- ✅ Passwords hashed with bcrypt
- ✅ JWT tokens with short expiry (15 min)
- ✅ Refresh token rotation
- ✅ CORS configured
- ✅ Input validation (express-validator)
- ✅ Payment signature verification
- ✅ SQL injection prevention (parameterized queries)
- ✅ Rate limiting (login/register)
- ✅ HTTPS recommended (production)
- ⚠️ TODO: CSRF tokens (POST/PUT/PATCH)
- ⚠️ TODO: API keys for mobile clients
- ⚠️ TODO: 2FA for teacher verification

---

## 📊 Metrics & Monitoring

Track:
- Active users (daily, monthly)
- Bookings completed per day
- Revenue per day/month
- Teacher churn rate
- Student repeat bookings
- Average rating per teacher
- Payment failure rate

---

**Last Updated:** 2026-08-18
