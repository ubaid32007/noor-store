/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.js'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: 'rgb(var(--ink) / <alpha-value>)', 2: 'rgb(var(--ink-2) / <alpha-value>)', 3: 'rgb(var(--ink-3) / <alpha-value>)', line: 'rgb(var(--ink-line) / <alpha-value>)' },
        ivory: { DEFAULT: 'rgb(var(--ivory) / <alpha-value>)', 2: '#EADFCB', 3: '#DCCFB6', ink: '#1B1410', mute: '#6E6354' },
        band: { DEFAULT: 'rgb(var(--band) / <alpha-value>)' },
        'on-gold': '#1B1410',
        gold: { DEFAULT: '#C9A24A', soft: '#E2C47E', deep: '#8F6E22' },
        oxblood: { DEFAULT: '#7B1E3A', soft: '#A63A59' }
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
      },
      letterSpacing: { wider2: '.22em', wider3: '.32em' },
      keyframes: {
        marquee: { to: { transform: 'translateX(-50%)' } },
        rise: { from: { opacity: 0, transform: 'translateY(18px)' }, to: { opacity: 1, transform: 'none' } },
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        slide: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } }
      },
      animation: { marquee: 'marquee 40s linear infinite', rise: 'rise .8s cubic-bezier(.2,.7,.2,1) both', fade: 'fade .3s ease both', slide: 'slide .35s cubic-bezier(.2,.7,.2,1) both' }
    }
  },
  plugins: []
};
