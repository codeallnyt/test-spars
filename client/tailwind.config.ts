import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        surface:             '#f8f9fa',
        'surface-low':       '#f1f4f6',
        'surface-container': '#eaeff1',
        'surface-white':     '#ffffff',
        // On-surface text
        'on-surface':        '#2b3437',
        'on-surface-var':    '#586064',
        outline:             '#737c7f',
        'outline-var':       '#abb3b7',
        // Brand Blue
        primary:             '#005bc1',
        'primary-dim':       '#0077b6',
        'primary-muted':     '#0096c7',
        'primary-light':     '#00b4d8',
        'primary-bg':        '#dbeafe',
        // Semantic
        success:             '#16a34a',
        'success-bg':        '#dcfce7',
        warning:             '#d97706',
        'warning-bg':        '#fef3c7',
        error:               '#9f403d',
        'error-bg':          '#fee2e2',
        // Dark accents
        'inverse-surface':   '#0c0f10',
        'dark-slate':        '#1e2329',
      },
      fontFamily: {
        sans:  ['Inter', 'sans-serif'],
        label: ['"Space Grotesk"', 'sans-serif'],
        mono:  ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '0.125rem',  // 2px — sharp, almost square
        lg:      '0.25rem',   // 4px — used sparingly
        xl:      '0.5rem',    // 8px — only for pill if ever needed
        full:    '9999px',
      },
      fontSize: {
        // SPARS type scale
        '2xs': ['8px',  { lineHeight: '1.3' }],  // card labels, nav group labels
        'xs':  ['9px',  { lineHeight: '1.4' }],  // button text, breadcrumbs, table headers
        'sm':  ['10px', { lineHeight: '1.5' }],  // nav items, toast text
        'base':['12px', { lineHeight: '1.5' }],  // body text, table cells
        'md':  ['13px', { lineHeight: '1.5' }],  // page titles
        'lg':  ['14px', { lineHeight: '1.4' }],  // modal titles
        'xl':  ['17px', { lineHeight: '1.3' }],  // SPARS wordmark
        '2xl': ['18px', { lineHeight: '1.3' }],  // sidebar wordmark
        // Metric values use JetBrains Mono at these sizes directly
        'metric-sm': ['20px', { lineHeight: '1', fontWeight: '700' }],
        'metric':    ['28px', { lineHeight: '1', fontWeight: '700' }],
        'metric-lg': ['32px', { lineHeight: '1', fontWeight: '700' }],
      },
      letterSpacing: {
        tight:  '-0.3px',
        base:   '0.01em',
        wide:   '0.1em',
        wider:  '0.12em',
        widest: '0.14em',
        label:  '0.15em',
        nav:    '0.16em',
      },
      boxShadow: {
        card:    '0 4px 20px rgba(0,91,193,0.07)',
        'card-md':'0 6px 24px rgba(0,91,193,0.09)',
        modal:   '0 12px 40px rgba(0,0,0,0.15)',
        toast:   '0 4px 16px rgba(0,0,0,0.2)',
        input:   '0 0 0 3px rgba(0,91,193,0.07)',
      },
      backgroundImage: {
        // Engineering grid background — apply to body/main content areas
        'engineering-grid':
          'linear-gradient(to right, rgba(171,179,183,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(171,179,183,0.07) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-20': '20px 20px',
      },
      height: {
        header:  '52px',
        tabs:    '44px',
        editbar: '34px',
      },
      width: {
        sidebar: '220px',
        modal:   '440px',
        'modal-lg': '500px',
      },
      transitionDuration: {
        fast: '120ms',
        base: '180ms',
        slow: '600ms',
        gauge: '900ms',
      },
      transitionTimingFunction: {
        'spars': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      animation: {
        'fade-in': 'fi 0.18s ease both',
        'pulse-slow': 'pulse 2s ease infinite',
      },
      keyframes: {
        fi: {
          from: { opacity: '0', transform: 'translateY(5px)' },
          to:   { opacity: '1', transform: 'none' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
