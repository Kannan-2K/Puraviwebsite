import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#0A0A0B',
        surface: '#141417',
        elevated: '#1C1C21',
        subtle: '#27272A',
        ink: '#F4F4F5',
        muted: '#A1A1AA',
        acid: '#D9FF00',
        danger: '#FF3B30',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
