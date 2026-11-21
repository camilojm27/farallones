import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../hooks/useTheme";
import { seatMarks } from "./logic";

interface SeatTicksProps {
  taken: number;
  /** Null for an event without a seat limit: nothing is drawn. */
  capacity: number | null | undefined;
  /** Height of each mark. 16 in a detail row, 18 on larger displays. */
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Seats (guide, section 6): one mark per person, taken in Montaña, free in
 * the empty-seat tint. Always shown next to a sentence ("16 of 20 going");
 * it never stands alone. Above 40 seats the row groups to 40 marks.
 */
export function SeatTicks({ taken, capacity, height = 16, style }: SeatTicksProps) {
  const { tokens: c } = useTheme();
  const { t } = useTranslation();
  const marks = seatMarks(taken, capacity);

  if (!marks || capacity == null) return null;

  return (
    <View
      style={[styles.row, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("brand.seats.label", { taken, capacity })}
    >
      {Array.from({ length: marks.total }, (_, index) => (
        <View
          key={index}
          style={[styles.mark, { height, backgroundColor: index < marks.filled ? c.seatFilled : c.seatEmpty }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 3,
  },
  mark: {
    flex: 1,
    borderRadius: 2,
  },
});
