import { StyleSheet } from "react-native";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import type { ThemeTokens } from "../../theme";
export const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  sheetBody: {
    paddingBottom: spacing.md,
  },
  sheetLabel: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  input: {
    ...textStyles.paragraphMedium,
    lineHeight: undefined,
    minHeight: 48,
    backgroundColor: c.inputBackground,
    borderWidth: 1.5,
    borderColor: c.inputBorder,
    borderRadius: radii.field,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: c.textPrimary,
  },
  inputMultiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  vehicleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radii.field,
    borderWidth: 2,
    borderColor: c.surfaceMuted,
    backgroundColor: c.surfaceMuted,
    marginBottom: spacing.sm,
  },
  vehicleOptionSelected: {
    borderColor: c.brand,
    backgroundColor: c.surface,
  },
  vehicleOptionText: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    flex: 1,
  },
  approvalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  approvalLabel: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  approvalHint: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
});
