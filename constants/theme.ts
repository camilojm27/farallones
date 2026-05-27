import { colors } from "./Colors";
import { typography } from "./typography";

export const navigationTheme = {
  dark: false,
  colors: {
    primary: colors.mountainPurple,
    background: colors.mistWhite,
    card: colors.white,
    text: colors.rockGray,
    border: colors.lightGray,
    notification: colors.adventureCoral,
  },
  fonts: {
    regular: {
      fontFamily: "System",
      fontWeight: typography.weights.regular as "400",
    },
    medium: {
      fontFamily: "System",
      fontWeight: typography.weights.medium as "500",
    },
    bold: {
      fontFamily: "System",
      fontWeight: typography.weights.bold as "700",
    },
    heavy: {
      fontFamily: "System",
      fontWeight: typography.weights.extrabold as "800",
    },
  },
};
