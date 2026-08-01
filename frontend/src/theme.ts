// Fuel Forecast editorial theme — white / charcoal / single accent
export const colors = {
  bg: "#F5F5F4",           // paper off-white background
  surface: "#FFFFFF",       // card white
  ink: "#111111",           // charcoal
  inkSoft: "#3F3F3F",       // secondary text
  inkMute: "#8A8A8A",       // muted labels
  hairline: "#D9D9D6",      // borders
  hairlineStrong: "#111111",// section dividers
  accent: "#B4241C",        // deep red
  accentSoft: "#F7E6E4",    // red tint bg
  rest: "#B8B8B4",          // rest day text
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  none: 0,
  sm: 2,
  md: 4,
  lg: 8,
};

export const type = {
  displayFamily: "Georgia",          // editorial fallback
  bodyFamily: "System",
  label: {
    fontSize: 11,
    letterSpacing: 1.4,
    fontWeight: "700" as const,
    textTransform: "uppercase" as const,
    color: colors.inkMute,
  },
  meta: {
    fontSize: 12,
    color: colors.inkSoft,
  },
};
