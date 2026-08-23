# Frontend Setup — Shriftlar

`index.html` faylining `<head>` qismiga qo'shing:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">
```

## Papka tuzilishi

```
frontend/
├── tailwind.config.js
├── src/
│   ├── lib/
│   │   └── api.js                    # fetch wrapper, token bilan
│   ├── components/
│   │   ├── VerifiedStamp.jsx         # "Tasdiqlangan ustoz" muhri
│   │   ├── StarRating.jsx            # reyting yulduzchalari
│   │   ├── AvailabilityTimetable.jsx # haftalik dars jadvali
│   │   └── BookingModal.jsx          # bron qilish oynasi
│   └── pages/
│       └── TeacherProfilePage.jsx    # asosiy profil sahifasi
```

## Bog'liqliklar

```bash
npm install react react-dom
npm install -D tailwindcss postcss autoprefixer
```

Bu komponentlar ilgari yaratilgan Node.js Auth/Teacher/Booking/Payment API'lariga (`GET /api/teachers/:id`, `POST /api/bookings`, `POST /api/payments/initiate`) ulanadi. `src/lib/api.js` dagi `API_BASE_URL`ni o'z serveringizga moslang.
