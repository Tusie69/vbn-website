export const tokens = {
  colors: {
    primary: '#135DA3',
    primaryDark: '#0F467A',
    navy: '#284080',
    blueLight: '#0868B0',
    // Chỉ dùng cho chữ liên kết trên bg (4.94:1). Trên bgAlt chỉ đạt 4.37:1, nên ở đó dùng primary (5.95:1).
    link: '#1E73BE',
    accent: '#A51F24',
    bg: '#FFFFFF',
    bgAlt: '#F1F1F1',
    text: '#0A0A0A',
    textMuted: '#5A5A5A',
    border: '#E0E0E0',
  },
  fontSizes: {
    banner: { desktop: 48, mobile: 30, weight: 700, lineHeight: 1.25 },
    pageTitle: { desktop: 36, mobile: 26, weight: 700, lineHeight: 1.25 },
    sectionTitle: { desktop: 28, mobile: 22, weight: 600, lineHeight: 1.25 },
    cardTitle: { desktop: 18, mobile: 17, weight: 600, lineHeight: 1.25 },
    body: { desktop: 17, mobile: 16, weight: 400, lineHeight: 1.6 },
    caption: { desktop: 14, mobile: 14, weight: 400, lineHeight: 1.6 },
  },
  spacing: {
    xs: 8,
    sm: 16,
    md: 24,
    lg: 32,
    xl: 48,
    '2xl': 80,
  },
  layout: {
    containerMax: 1200,
    margin: { desktop: 24, mobile: 16 },
    columns: 12,
    gutter: 24,
    sectionGap: { desktop: 80, mobile: 48 },
  },
  // Giá trị px của từng khóa. Lưu ý: lg là 1200, không phải 1024 như mặc định của Tailwind.
  // xs = 480, sm = 768, md = 992, lg = 1200
  breakpoints: {
    xs: 480,
    sm: 768,
    md: 992,
    lg: 1200,
  },
  proseMaxWidth: 720,
} as const
