/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // "O'qituvchi kartochkasi" konsepsiyasi uchun token tizimi
        ink: '#1B2A4A',      // sarlavhalar, asosiy matn
        paper: '#F7F5EF',    // fon (issiq oq, lekin standart AI-krem emas)
        brand: {
          50: '#EEF1F8',
          100: '#D6DEEF',
          400: '#5B76B0',
          600: '#2D4A8A',    // asosiy tugmalar, havolalar
          700: '#213868',
          900: '#16264A',
        },
        mustard: {
          400: '#E0A526',    // reyting, narx belgisi
          500: '#C98D14',
        },
        sage: {
          500: '#3F7A5C',    // tasdiqlangan, muvaffaqiyatli holat
          600: '#2F5F46',
        },
        brick: {
          600: '#B4472F',    // faqat bekor qilish/xatolik uchun
        },

        // Bosh sahifa (marketing/landing) uchun token to'plami — toq qizil/qora/jigarrang
        coal: {
          DEFAULT: '#161311',  // deyarli qora — sarlavhalar, navbar matni
          800: '#211C18',
        },
        rust: {
          50: '#FCEEE8',
          400: '#E8703F',
          500: '#D9481F',      // asosiy CTA, brend rangi
          600: '#B93A16',
        },
        umber: {
          100: '#E4D3C4',
          400: '#8C5A3C',
          600: '#6B4226',      // ikkinchi darajali fon/urg'u
        },
        sand: '#F3ECE2',        // bosh sahifa foni (issiq, lekin standart krem emas)
      },
      fontFamily: {
        display: ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        // Chiziqli daftar varag'i effekti (bio, sharh bloklari uchun)
        'ruled': 'repeating-linear-gradient(to bottom, transparent, transparent 27px, rgba(27,42,74,0.08) 28px)',
      },
    },
  },
  plugins: [],
};
