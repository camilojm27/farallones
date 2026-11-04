import { View, Text, Image, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface AvatarProps {
  source?: { uri: string } | null;
  name?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

function getInitials(name?: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("") || "?";
}

export function Avatar({ source, name, size = 48, style }: AvatarProps) {
  const styles = useThemedStyles(makeStyles);
  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.container, round, style]}>
      {source?.uri ? (
        <Image source={source} style={[styles.image, round]} />
      ) : (
        <View style={[styles.placeholder, round]}>
          <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{getInitials(name)}</Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      overflow: "hidden",
    },
    image: {
      resizeMode: "cover",
    },
    placeholder: {
      backgroundColor: c.brandSubtleStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    initials: {
      color: c.brandStrong,
      fontWeight: "700",
    },
  });
