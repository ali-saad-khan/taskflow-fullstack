import { useColorScheme } from "react-native";

export interface Theme {
  dark: boolean;
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  primary: string;
  onPrimary: string;
  danger: string;
  input: string;
}

export const LIGHT: Theme = {
  dark: false,
  background: "#f4f6fb",
  card: "#ffffff",
  text: "#101828",
  subtext: "#5b6577",
  border: "#d7dce6",
  primary: "#2f4fd8",
  onPrimary: "#ffffff",
  danger: "#b3261e",
  input: "#ffffff",
};

export const DARK: Theme = {
  dark: true,
  background: "#0c111d",
  card: "#161d2e",
  text: "#eef1f8",
  subtext: "#a3aec2",
  border: "#2b3550",
  primary: "#7c97ff",
  onPrimary: "#0a1030",
  danger: "#ff8a80",
  input: "#111827",
};

export function useTheme(): Theme {
  return useColorScheme() === "dark" ? DARK : LIGHT;
}
