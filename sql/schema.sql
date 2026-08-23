-- =====================================================================
-- Education Marketplace — PostgreSQL Schema
-- Rollar: student, teacher, admin
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- gen_random_uuid() uchun

-- ---------------------------------------------------------------------
-- ENUM turlari
-- ---------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'blocked', 'pending_verification');
CREATE TYPE teacher_verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded', 'failed');
CREATE TYPE payment_provider AS ENUM ('click', 'payme', 'cash');

-- ---------------------------------------------------------------------
-- 1. USERS — barcha rollar uchun umumiy jadval
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role                user_role NOT NULL DEFAULT 'student',
    full_name           VARCHAR(150) NOT NULL,
    email               VARCHAR(255) UNIQUE,
    phone               VARCHAR(20) UNIQUE NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    avatar_url          TEXT,
    status              user_status NOT NULL DEFAULT 'pending_verification',
    email_verified_at   TIMESTAMPTZ,
    phone_verified_at   TIMESTAMPTZ,
    last_login_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_email ON users(email);

-- ---------------------------------------------------------------------
-- 2. REFRESH TOKENS — JWT refresh-token saqlash (rotatsiya + revoke uchun)
-- ---------------------------------------------------------------------
CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255) NOT NULL,   -- token o'zi emas, hash saqlanadi
    user_agent      TEXT,
    ip_address      INET,
    revoked_at      TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens(token_hash);

-- ---------------------------------------------------------------------
-- 3. PASSWORD RESET / OTP — parolni tiklash va telefon tasdiqlash uchun
-- ---------------------------------------------------------------------
CREATE TABLE otp_codes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    phone           VARCHAR(20) NOT NULL,
    code_hash       VARCHAR(255) NOT NULL,
    purpose         VARCHAR(30) NOT NULL,     -- 'register' | 'reset_password' | 'login'
    attempts        SMALLINT NOT NULL DEFAULT 0,
    expires_at      TIMESTAMPTZ NOT NULL,
    consumed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_otp_codes_phone ON otp_codes(phone);

-- ---------------------------------------------------------------------
-- 4. SUBJECTS — fanlar katalogi (IELTS, Matematika, IT va h.k.)
-- ---------------------------------------------------------------------
CREATE TABLE subjects (
    id              SERIAL PRIMARY KEY,
    name_uz         VARCHAR(100) NOT NULL,
    name_ru         VARCHAR(100),
    category        VARCHAR(50),              -- 'til', 'aniq_fanlar', 'IT' va h.k.
    slug            VARCHAR(100) UNIQUE NOT NULL
);

-- ---------------------------------------------------------------------
-- 5. TEACHER_PROFILES — o'qituvchiga oid qo'shimcha ma'lumotlar
-- ---------------------------------------------------------------------
CREATE TABLE teacher_profiles (
    user_id                 UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bio                     TEXT,
    experience_years        SMALLINT DEFAULT 0,
    price_per_hour          NUMERIC(10,2) NOT NULL DEFAULT 0,
    currency                VARCHAR(3) NOT NULL DEFAULT 'UZS',
    video_intro_url         TEXT,
    verification_status     teacher_verification_status NOT NULL DEFAULT 'unverified',
    verification_doc_url    TEXT,              -- diplom/sertifikat skani
    rating_avg              NUMERIC(3,2) DEFAULT 0,
    rating_count            INTEGER DEFAULT 0,
    total_lessons_completed INTEGER DEFAULT 0,
    is_online                BOOLEAN DEFAULT TRUE,
    is_offline               BOOLEAN DEFAULT FALSE,
    city                     VARCHAR(100),
    created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE teacher_subjects (
    teacher_id      UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE CASCADE,
    subject_id      INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    PRIMARY KEY (teacher_id, subject_id)
);

CREATE INDEX idx_teacher_profiles_price ON teacher_profiles(price_per_hour);
CREATE INDEX idx_teacher_profiles_rating ON teacher_profiles(rating_avg DESC);

-- ---------------------------------------------------------------------
-- 6. TEACHER AVAILABILITY — bo'sh vaqtlar kalendari
-- ---------------------------------------------------------------------
CREATE TABLE teacher_availability (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id      UUID NOT NULL REFERENCES teacher_profiles(user_id) ON DELETE CASCADE,
    weekday         SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
    start_time      TIME NOT NULL,
    end_time        TIME NOT NULL,
    is_recurring    BOOLEAN DEFAULT TRUE
);

-- ---------------------------------------------------------------------
-- 7. BOOKINGS — dars bandlovi (platforma ichida bo'lishi majburiy)
-- ---------------------------------------------------------------------
CREATE TABLE bookings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL REFERENCES users(id),
    teacher_id      UUID NOT NULL REFERENCES teacher_profiles(user_id),
    subject_id      INTEGER REFERENCES subjects(id),
    scheduled_at    TIMESTAMPTZ NOT NULL,
    duration_min    SMALLINT NOT NULL DEFAULT 60,
    status          booking_status NOT NULL DEFAULT 'pending',
    price_amount    NUMERIC(10,2) NOT NULL,
    commission_pct  NUMERIC(5,2) NOT NULL DEFAULT 15.00,
    meeting_url     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bookings_student ON bookings(student_id);
CREATE INDEX idx_bookings_teacher ON bookings(teacher_id);
CREATE INDEX idx_bookings_scheduled_at ON bookings(scheduled_at);

-- ---------------------------------------------------------------------
-- 8. PAYMENTS — Click / Payme integratsiyasi uchun
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID NOT NULL REFERENCES bookings(id),
    provider        payment_provider NOT NULL,
    provider_tx_id  VARCHAR(100),
    amount          NUMERIC(10,2) NOT NULL,
    status          payment_status NOT NULL DEFAULT 'pending',
    paid_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_booking ON payments(booking_id);

-- ---------------------------------------------------------------------
-- 9. REVIEWS — reyting va sharhlar (faqat completed booking'dan keyin)
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID UNIQUE NOT NULL REFERENCES bookings(id),
    student_id      UUID NOT NULL REFERENCES users(id),
    teacher_id      UUID NOT NULL REFERENCES teacher_profiles(user_id),
    rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Trigger: updated_at avtomatik yangilanishi
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_teacher_profiles_updated_at
    BEFORE UPDATE ON teacher_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
