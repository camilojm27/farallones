import { View, Text, Image, StyleSheet, ViewStyle } from "react-native";
import { colors } from "../../constants/Colors";
import { typography } from "../../constants/typography";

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

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
  image: {
    resizeMode: "cover",
  },
  placeholder: {
    backgroundColor: colors.dawnYellow,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: colors.mountainPurple,
    fontWeight: typography.weights.bold,
  },
});
