import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#1B4D2E', 700: '#133821', 600: '#225E39', 100: '#EDF4EC' },
        ivory: { DEFAULT: '#FAFBF9', dark: '#F1F4F0' },
        mint: { DEFAULT: '#C4F241', soft: '#EDF4EC', light: '#F4F8F3', dark: '#B3E32B' },
        terra: { DEFAULT: '#DC2626', 700: '#B91C1C', 100: '#FEE2E2' },
        gold: { DEFAULT: '#D7B56D', 100: '#F4EAD5' },
        ink: '#111A14'
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'Noto Sans Ethiopic', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'Noto Sans Ethiopic', 'sans-serif'],
        serif: ['Fraunces', 'Noto Sans Ethiopic', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      boxShadow: {
        card: '0 1px 3px rgba(17,26,20,.04), 0 6px 20px rgba(17,26,20,.05)',
        elevated: '0 16px 40px -12px rgba(17,26,20,.14)'
      }
    }
  },
  plugins: []
} satisfies Config;
