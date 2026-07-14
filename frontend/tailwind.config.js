/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: '#0B111E', // Merged entry
        surface: '#151F32',    // New entry
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#EA580C', // Merged entry
          hover: '#F97316',   // New entry
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        textPrimary: '#F8FAFC', // New entry
        textMuted: '#94A3B8',   // New entry
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        card: '1.25rem', // New entry
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(0, 0, 0, 0.4)',      // New entry
        floating: '0 8px 32px -4px rgba(0, 0, 0, 0.5)',  // New entry
      },
    },
  },
  plugins: [],
}