/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Fraunces"', 'serif'],
        sans: ['"Inter Tight"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        // ELLIA — Violet (brand) + Gold (accent)
        brand: {
          DEFAULT: '#7C3AED',
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
          950: '#2E1065',
        },
        gold: {
          DEFAULT: '#D4AF37',
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D4AF37',
          700: '#B7791F',
          800: '#92400E',
          900: '#78350F',
        },
        // Alias for old forest-* references → now gold
        forest: {
          DEFAULT: '#D4AF37',
          50: '#FFFBEB',
          500: '#F59E0B',
          700: '#B7791F',
          900: '#78350F',
        },
        ink: {
          DEFAULT: '#0B0612',
          900: '#0B0612',
          800: '#160B26',
          700: '#1F1235',
        },
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))'
        }
      },
      backgroundImage: {
        'gradient-premium': 'linear-gradient(135deg, #7C3AED 0%, #4C1D95 50%, #0B0612 100%)',
        'gradient-gold': 'linear-gradient(135deg, #FBBF24 0%, #D4AF37 50%, #92400E 100%)',
        'gradient-violet-gold': 'linear-gradient(135deg, #7C3AED 0%, #D4AF37 100%)',
        'aurora': 'radial-gradient(circle at 20% 30%, rgba(124,58,237,0.45) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(212,175,55,0.35) 0%, transparent 50%), radial-gradient(circle at 50% 100%, rgba(76,29,149,0.6) 0%, transparent 50%)',
      },
      boxShadow: {
        'gold-glow': '0 0 0 1px rgba(212,175,55,0.3), 0 20px 40px -20px rgba(212,175,55,0.4)',
        'violet-glow': '0 0 0 1px rgba(124,58,237,0.3), 0 20px 60px -20px rgba(124,58,237,0.6)',
        'premium': '0 30px 80px -30px rgba(76,29,149,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
      },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up':   { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        'pulse-ring':     { '0%': { transform: 'scale(0.8)', opacity: '0.7' }, '100%': { transform: 'scale(2.2)', opacity: '0' } },
        'wave':           { '0%, 100%': { transform: 'scaleY(0.4)' }, '50%': { transform: 'scaleY(1)' } },
        'fade-up':        { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'shimmer':        { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        'float':          { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-12px)' } },
        'aurora-shift':   { '0%, 100%': { transform: 'translate(0, 0) scale(1)' }, '33%': { transform: 'translate(30px, -30px) scale(1.05)' }, '66%': { transform: 'translate(-20px, 20px) scale(0.95)' } },
        'spin-slow':      { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wave': 'wave 1s ease-in-out infinite',
        'fade-up': 'fade-up 0.5s ease-out both',
        'shimmer': 'shimmer 3s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'aurora-shift': 'aurora-shift 15s ease-in-out infinite',
        'spin-slow': 'spin-slow 20s linear infinite',
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
};
