-- =====================================================================
-- Boshlang'ich test ma'lumotlari (seed) — faqat DEVELOPMENT uchun
-- Ishlatish: psql -U postgres -d edu_marketplace -f sql/seed.sql
-- =====================================================================

INSERT INTO subjects (name_uz, name_ru, category, slug) VALUES
  ('IELTS', 'IELTS', 'til', 'ielts'),
  ('Ingliz tili', 'Английский язык', 'til', 'ingliz-tili'),
  ('IT dasturlash', 'ИТ программирование', 'IT', 'it-dasturlash'),
  ('Python', 'Python', 'IT', 'python'),
  ('Matematika', 'Математика', 'maktab', 'matematika'),
  ('Fizika', 'Физика', 'maktab', 'fizika')
ON CONFLICT (slug) DO NOTHING;

-- Birinchi adminni yaratish uchun: avval saytda oddiy foydalanuvchi
-- sifatida (masalan telefon +998901234567 bilan) ro'yxatdan o'ting,
-- keyin shu buyruq bilan uni admin qiling:
--
--   UPDATE users SET role = 'admin', status = 'active'
--   WHERE phone = '+998901234567';
--
-- (Admin rolini frontend orqali ro'yxatdan o'tishda tanlab bo'lmaydi —
-- bu ataylab shunday, xavfsizlik uchun. Faqat shu SQL orqali beriladi.)
