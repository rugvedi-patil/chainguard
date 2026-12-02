/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'evidence-dark': '#050F0B',
        'evidence-navy': '#091B13',
        'evidence-blue': '#10251B',
        'evidence-accent': '#79AC8B',
        'evidence-cyan': '#A5C9AF',
        'evidence-green': '#75B798',
        'evidence-red': '#D58A80',
        'evidence-yellow': '#C7AA6D',
        'evidence-glass': 'rgba(255,255,255,0.05)',
      },
      fontFamily: {
        mono: ['IBM Plex Mono', 'Courier New', 'monospace'],
        display: ['Barlow Semi Condensed', 'Impact', 'sans-serif'],
        body: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'scan': 'scan 2s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'fadeIn': 'fadeIn 0.5s ease-out',
        'slideUp': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' }
        },
        glow: {
          '0%': { boxShadow: '0 0 5px #79AC8B, 0 0 10px #79AC8B' },
          '100%': { boxShadow: '0 0 20px #79AC8B, 0 0 40px #A5C9AF' }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        }
      }
    }
  },
  plugins: []
};
