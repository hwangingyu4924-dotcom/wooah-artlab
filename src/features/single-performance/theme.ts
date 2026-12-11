import type { CSSProperties } from "react";
import type {
  PerformanceThemePreset,
  PerformanceThemeTokens,
} from "./types";

/**
 * Editorial + Minimal design system tokens.
 * Base palette follows the WOOAH ART LAB poster direction: paper ivory,
 * black typography, thin rules, and a concentrated red accent.
 * Each performance can override `accent` or full tokens independently.
 */
export const DEFAULT_EDITORIAL_TOKENS: PerformanceThemeTokens = {
  bgPage: "#F4F0E7",
  bgSurface: "#FBF9F5",
  bgSubtle: "#EAE5DC",
  textPrimary: "#171717",
  textSecondary: "#59554F",
  accent: "#C51818",
  accentText: "#FFFFFF",
  border: "#BDB6AA",
  radiusCard: "3px",
  radiusControl: "3px",
};

export const PERFORMANCE_THEME_PRESETS: PerformanceThemePreset[] = [
  {
    id: "editorial-wooah",
    name: "WOOAH ART LAB 에디토리얼",
    description: "아이보리 페이퍼, 검정 타이포그래피, 강렬한 레드 포인트",
    tokens: DEFAULT_EDITORIAL_TOKENS,
  },
  {
    id: "editorial-ink",
    name: "모노크롬 잉크",
    description: "흑백/차콜 중심 포스터에 맞추는 무채색 강조 토큰 예시",
    tokens: {
      ...DEFAULT_EDITORIAL_TOKENS,
      accent: "#111111",
      accentText: "#FFFFFF",
    },
  },
  {
    id: "editorial-burgundy",
    name: "소극장 버건디",
    description: "따뜻한 적갈색 계열 포스터에 맞추는 강조 색상 교체 예시",
    tokens: {
      ...DEFAULT_EDITORIAL_TOKENS,
      accent: "#8E1111",
      accentText: "#FFFFFF",
    },
  },
];

export function getThemePreset(presetId?: string): PerformanceThemePreset {
  return (
    PERFORMANCE_THEME_PRESETS.find((preset) => preset.id === presetId) ??
    PERFORMANCE_THEME_PRESETS[0]
  );
}

export function resolvePerformanceTokens(
  presetId?: string,
  overrides?: Partial<PerformanceThemeTokens>,
): PerformanceThemeTokens {
  const base = getThemePreset(presetId).tokens;
  return {
    ...base,
    ...overrides,
  };
}

export function themeTokensToStyle(
  tokens: PerformanceThemeTokens,
): CSSProperties {
  return {
    "--spb-bg-page": tokens.bgPage,
    "--spb-bg-surface": tokens.bgSurface,
    "--spb-bg-subtle": tokens.bgSubtle,
    "--spb-text-primary": tokens.textPrimary,
    "--spb-text-secondary": tokens.textSecondary,
    "--spb-accent": tokens.accent,
    "--spb-accent-text": tokens.accentText,
    "--spb-border": tokens.border,
    "--spb-radius-card": tokens.radiusCard,
    "--spb-radius-control": tokens.radiusControl,
  } as CSSProperties;
}
