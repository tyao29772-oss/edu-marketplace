# Education Marketplace — API Dokumentatsiyasi

## Setup & Launch

### 1. Dependencies o'rnatish
```bash
npm install
```

### 2. Database yaratish
```bash
createdb edu_marketplace
psql edu_marketplace < sql/schema.sql
```

### 3. .env faylni konfiguratsiya qilish
```bash
cp .env.example .env
```

`.env` faylida:
- `DATABASE_URL` — PostgreSQL URL
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — **mustahil ravishda o'zgartiring** (kriptografik qiymat)
- `CLICK_MERCHANT_KEY`, `PAYME_API_KEY` — to'lov provayderi uchun

### 4. Server ishga tushirish
```bash
npm run dev    # Development (nodemon bilan)
npm start      # Production
```

Server `localhost:4000` da ishga tushadi.

---

## API Endpoints

### AUTH ENDPOINTS

#### 1. **POST /api/auth/register** — Ro'yxatdan o'tish
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Abdullayev Ali",
    "phone": "+998901234567",
    "email": "ali@example.com",
    "password": "SecurePassword123",
    "role": "student"  # yoki "teacher"
  }'
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "full_name": "Abdullayev Ali",
    "phone": "+998901234567",
    "role": "student",
    "status": "pending_verification"
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### 2. **POST /api/auth/login** — Kirish
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+998901234567",
    "password": "SecurePassword123"
  }'
```

#### 3. **POST /api/auth/refresh** — Token yangilash
```bash
curl -X POST http://localhost:4000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "eyJhbGciOiJIUzI1NiIs..."}'
```

#### 4. **GET /api/auth/me** — Joriy foydalanuvchi
```bash
curl -X GET http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

#### 5. **POST /api/auth/logout** — Chiqish
```bash
curl -X POST http://localhost:4000/api/auth/logout \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "eyJhbGciOiJIUzI1NiIs..."}'
```

---

### TEACHER ENDPOINTS

#### 1. **GET /api/teachers/:id** — O'qituvchi profilini ko'rish (public)
```bash
curl http://localhost:4000/api/teachers/uuid-here
```

#### 2. **GET /api/teachers/search** — O'qituvchi qidirish
```bash
curl "http://localhost:4000/api/teachers/search?subjectId=1&minPrice=50000&maxPrice=200000&city=Tashkent&page=1&limit=10"
```

#### 3. **PUT /api/teachers/profile** — O'z profilni yangilash (Auth)
```bash
curl -X PUT http://localhost:4000/api/teachers/profile \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bio": "Men IELTS va IT fanlarini o\'qitaman",
    "experienceYears": 5,
    "pricePerHour": 150000,
    "videoIntroUrl": "https://youtube.com/...",
    "isOnline": true,
    "city": "Tashkent"
  }'
```

#### 4. **POST /api/teachers/subjects** — Fan qo'shish (Auth)
```bash
curl -X POST http://localhost:4000/api/teachers/subjects \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"subjectId": 1}'
```

#### 5. **DELETE /api/teachers/subjects/:subjectId** — Fan o'chirish (Auth)
```bash
curl -X DELETE http://localhost:4000/api/teachers/subjects/1 \
  -H "Authorization: Bearer TOKEN"
```

#### 6. **POST /api/teachers/availability** — Bo'sh vaqt qo'shish (Auth)
```bash
curl -X POST http://localhost:4000/api/teachers/availability \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "weekday": 1,
    "startTime": "09:00:00",
    "endTime": "17:00:00",
    "isRecurring": true
  }'
```

---

### BOOKING ENDPOINTS

#### 1. **POST /api/bookings** — Dars bron qilish (o'quvchi)
```bash
curl -X POST http://localhost:4000/api/bookings \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "uuid-here",
    "subjectId": 1,
    "scheduledAt": "2026-08-25T14:00:00Z",
    "durationMin": 60
  }'
```

#### 2. **GET /api/bookings/me** — Mening bronlarni ko'rish (Auth)
```bash
curl "http://localhost:4000/api/bookings/me?status=confirmed&page=1&limit=10" \
  -H "Authorization: Bearer TOKEN"
```

#### 3. **GET /api/bookings/:id** — Bitta bronni ko'rish (Auth)
```bash
curl http://localhost:4000/api/bookings/uuid-here \
  -H "Authorization: Bearer TOKEN"
```

#### 4. **PATCH /api/bookings/:id/confirm** — Bronni tasdiqlash (o'qituvchi)
```bash
curl -X PATCH http://localhost:4000/api/bookings/uuid-here/confirm \
  -H "Authorization: Bearer TOKEN"
```

#### 5. **PATCH /api/bookings/:id/complete** — Darsni tugallash (o'qituvchi)
```bash
curl -X PATCH http://localhost:4000/api/bookings/uuid-here/complete \
  -H "Authorization: Bearer TOKEN"
```

#### 6. **PATCH /api/bookings/:id/cancel** — Bronni bekor qilish (o'quvchi)
```bash
curl -X PATCH http://localhost:4000/api/bookings/uuid-here/cancel \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Men vaqtim o'\''tmadi"}'
```

#### 7. **POST /api/bookings/:id/review** — Sharh qo'shish (o'quvchi)
```bash
curl -X POST http://localhost:4000/api/bookings/uuid-here/review \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "rating": 5,
    "comment": "Ajoyib o'\''qituvchi, tavsiya qilaman!"
  }'
```

---

### SUBJECT ENDPOINTS

#### 1. **GET /api/subjects** — Barcha fanlar (public)
```bash
curl "http://localhost:4000/api/subjects?category=til&search=IELTS"
```

#### 2. **GET /api/subjects/:id** — Bitta fan (public)
```bash
curl http://localhost:4000/api/subjects/1
```

#### 3. **GET /api/subjects/:id/teachers** — Bu fan uchun o'qituvchilar (public)
```bash
curl "http://localhost:4000/api/subjects/1/teachers?page=1&limit=10"
```

---

### PAYMENT ENDPOINTS

#### 1. **Click Payment Gateway**

**Prepare (Click serverdan biz'ga):**
```
POST /api/payments/click/prepare
Body: click_trans_id, merchant_trans_id, amount, sign_string ...
```

**Complete:**
```
POST /api/payments/click/complete
Body: click_trans_id, merchant_trans_id, amount, sign_string ...
```

#### 2. **Payme Payment Gateway**

**JSON-RPC 2.0 API:**
```bash
curl -X POST http://localhost:4000/api/payments/payme/invoke \
  -H "Authorization: Basic BASE64(API_KEY:)" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "CheckPerformTransaction",
    "params": {
      "account": {"booking_id": "uuid-here"},
      "amount": 15000000
    },
    "id": 1
  }'
```

**Methods:**
- `CheckPerformTransaction` — To'lovni tekshir
- `CreateTransaction` — To'lov yaratish
- `PerformTransaction` — To'lovni tasdiqlash
- `CancelTransaction` — To'lovni bekor qilish
- `CheckTransactionStatus` — Holatlini tekshir

#### 3. **GET /api/payments/:bookingId** — To'lovning statusini tekshir
```bash
curl http://localhost:4000/api/payments/booking-uuid-here
```

---

## Error Handling

API quyidagi status kodlarini qaytaradi:

| Kod | Ma'nosi |
|-----|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Unprocessable Entity |
| 500 | Server Error |

**Error Response:**
```json
{
  "error": "Tavsiflovchi xat",
  "details": {...}
}
```

---

## Database Seeding (Faqat Development)

Boshlang'ich fanlar ro'yxatini qo'shish uchun:

```bash
psql -U postgres -d edu_marketplace -f sql/seed.sql
```

Birinchi admin hisobini yaratish uchun:
1. Saytda oddiy foydalanuvchi sifatida ro'yxatdan o'ting
2. Keyin shu SQL buyrug'ini bering (telefon raqamingizni qo'yib):

```sql
UPDATE users SET role = 'admin', status = 'active' WHERE phone = '+998901234567';
```

(Admin rolini ro'yxatdan o'tish formasida tanlab bo'lmaydi — bu ataylab shunday, xavfsizlik uchun.)

---

## JWT Token Structure

**Access Token:** 15 daqiqa davomli
**Refresh Token:** 30 kun davomli

Refresh tokenlar bazada `token_hash` ko'rinishida saqlanadi (security best practice).

---

## Next Steps

1. **Frontend** — React/Vue bilan veb interfeys
2. **Mobile** — React Native yoki Flutter
3. **Admin Panel** — O'qituvchi verifikatsiyasi, reyting nazorati
4. **Email/SMS** — Bildirishnomalar
5. **Video Calling** — Agora/Twilio integratsiyasi
