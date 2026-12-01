import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // AWA Fleet Guards Brand Tokens
        navy: {
          DEFAULT: '#14213D',
          800: '#1B2B4E',
          950: '#0D1629',
        },
        royal: '#283A88',
        ocean: {
          DEFAULT: '#2A7EBD',
          strong: '#236CA6',
        },
        sky: '#329BCF',
        turquoise: {
          DEFAULT: '#65C2C8',
          deep: '#48B0B8',
        },
        mint: '#7FC4A5',
        slate: '#8493A5',
        offwhite: '#F5F7FA',
        mist: '#EEF2F6',
        ink: {
          DEFAULT: '#14213D',
          muted: '#4A5872',
        },
        line: '#DDE3EA',
        warn: '#C98A1B',

        // Primary scale mapped to AWA Corporate Blue / Ocean / Royal
        primary: {
          50: '#EDF5FB',
          100: '#D6E8F6',
          200: '#AED2EE',
          300: '#7BB5E1',
          400: '#329BCF',
          500: '#2A7EBD',
          600: '#236CA6',
          700: '#283A88',
        },

        // Semantic tokens harmonized with AWA palette
        success: {
          light: '#E6F5EE',
          DEFAULT: '#7FC4A5',
          dark: '#1E6A4C',
        },
        warning: {
          light: '#FDF4E3',
          DEFAULT: '#C98A1B',
          dark: '#8A5B0B',
        },
        danger: {
          light: '#FCECEB',
          DEFAULT: '#C2413A',
          dark: '#8B2621',
        },
        info: {
          light: '#EDF5FB',
          DEFAULT: '#2A7EBD',
          dark: '#14213D',
        },
        gray: {
          50: '#F5F7FA',
          100: '#EEF2F6',
          200: '#DDE3EA',
          300: '#C5CFD9',
          400: '#8493A5',
          500: '#64748B',
          600: '#4A5872',
          700: '#2D3C59',
          800: '#1B2B4E',
          900: '#14213D',
        },
      },
      borderRadius: {
        card: '14px',
        panel: '20px',
        btn: '12px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,33,61,0.04), 0 10px 28px -12px rgba(20,33,61,0.14)',
        'card-hover': '0 2px 4px rgba(20,33,61,0.05), 0 24px 48px -20px rgba(20,33,61,0.28)',
        panel: '0 1px 2px rgba(20,33,61,0.04), 0 12px 32px -12px rgba(20,33,61,0.18)',
        lift: '0 2px 4px rgba(20,33,61,0.05), 0 24px 48px -20px rgba(20,33,61,0.28)',
      },
      fontFamily: {
        sans: ['var(--font-rubik)', 'var(--font-cairo)', 'Rubik', 'Cairo', 'system-ui', 'sans-serif'],
        anton: ['var(--font-anton)', 'var(--font-cairo)', 'Anton', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(16px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateX(0) scale(1)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 200ms ease-out',
        slideIn: 'slideIn 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
