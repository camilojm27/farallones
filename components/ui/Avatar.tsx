import { View, Text, Image, StyleSheet, ViewStyle } from "react-native";
import { typography } from "../../constants/typography";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface AvatarProps {
  source?: { uri: string } | null;
  name?: string;
  size?: number;
  style?: ViewStyle;
}

function getInitials(name?: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");
}

export function Avatar({ source, name, size = 48, style }: AvatarProps) {
  const styles = useThemedStyles(makeStyles);
  const fontSize = size * 0.4;
  const initials = getInitials(name);

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      {source?.uri ? (
        <Image
          source={source}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { width: size, height: size, borderRadius: size / 2 },
          ]}
        >
          <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (t: ThemeTokens) =>
  StyleSheet.create({
    container: {
      overflow: "hidden",
    },
    image: {
      resizeMode: "cover",
    },
    placeholder: {
      backgroundColor: t.highlight,
      alignItems: "center",
      justifyContent: "center",
    },
    initials: {
      color: t.onHighlight,
      fontWeight: typography.weights.bold,
    },
  });
