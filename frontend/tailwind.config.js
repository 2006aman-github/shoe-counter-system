/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // High-contrast, temple-inspired palette: deep maroon (auspicious,
        // instantly recognizable in a temple context), warm marigold accent,
        // and a near-black ink for text so text stays legible in bright
        // outdoor light near a temple entrance.
        ink: '#1A1410',
        maroon: {
          50: '#FBEFEF',
          100: '#F3D6D6',
          400: '#A83232',
          500: '#7A1E1E',
          600: '#5C1616',
          700: '#3F0F0F',
        },
        marigold: {
          400: '#F2B33D',
          500: '#E2991C',
          600: '#B87613',
        },
        leaf: {
          500: '#2F6B4F',
          600: '#245239',
        },
        sand: '#FBF7EF',
      },
      fontFamily: {
        display: ['"Poppins"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(26, 20, 16, 0.08)',
      },
    },
  },
  plugins: [],
};
