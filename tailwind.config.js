/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#172033',
          dark: '#0f1624',
          light: '#23304c',
          card: '#1c263d',
        },
        teal: {
          DEFAULT: '#087F8C',
          light: '#0ba1b2',
          dark: '#06636d',
          subtle: '#E6F4F6',
          subtleDark: '#0b2e35',
        },
        mint: {
          DEFAULT: '#DDF5ED',
          light: '#eefaf5',
          dark: '#1c4a3b',
        },
        warmWhite: '#FAFAF7',
        lightGray: {
          DEFAULT: '#E8EAED',
          border: '#D3D7DC',
          bg: '#F3F4F6',
        },
        darkText: '#202631',
        totalGreen: {
          DEFAULT: '#16865C',
          light: '#1ea571',
          bg: '#E8F5EF',
          darkBg: '#0e3a29',
        },
        actionRed: {
          DEFAULT: '#D94848',
          hover: '#c23b3b',
          bg: '#FDF0F0',
        },
        highlightAmber: {
          DEFAULT: '#F2B544',
          light: '#f7c870',
          bg: '#FEF8EC',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
      },
    },
  },
  plugins: [],
};

