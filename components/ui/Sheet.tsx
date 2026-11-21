import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/**
 * The bottom sheet: a grab handle, a left-aligned title in the compact
 * display face and the content. Corner 32 on iOS, 28 on Android. A sheet
 * floats, so it is allowed real elevation.
 *
 * It rides on top of the keyboard. A modal is its own window, so the screen
 * behind it never resizes for the keyboard; the sheet has to lift itself, on
 * both platforms, or a code or name field ends up under the keys.
 */
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView style={styles.frame} behavior="padding">
        <Pressable
          style={styles.overlay}
          onPress={onClose}
          accessibilityRole="button"
        />
        <View style={styles.sheet}>
          <View style={styles.handleArea}>
            <View style={styles.handle} />
          </View>
          {title && (
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
              {title}
            </Text>
          )}
          <ScrollView
            style={styles.content}
            bounces={false}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    // The sheet sits in the flow at the bottom (not absolutely positioned),
    // so the keyboard padding below it pushes it up.
    frame: {
      flex: 1,
      justifyContent: "flex-end",
    },
    overlay: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: c.scrim,
    },
    sheet: {
      maxHeight: SCREEN_HEIGHT * 0.85,
      backgroundColor: c.surface,
      borderTopLeftRadius: radii.sheet,
      borderTopRightRadius: radii.sheet,
      paddingBottom: spacing["3xl"],
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 16,
    },
    handleArea: {
      alignItems: "center",
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: radii.pill,
      backgroundColor: c.borderStrong,
    },
    title: {
      ...textStyles.headingXSmall,
      color: c.textPrimary,
      paddingHorizontal: spacing.xl,
      paddingBottom: spacing.sm,
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
  });
