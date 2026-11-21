import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Avatar } from "../ui";
import { NightHeader, NightIconButton } from "../brand";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";
import type { User } from "../../context/AuthContext";

/**
 * The Noche header of Perfil: the first name as the big word, one sentence on
 * what this page is for and who sees it, settings at the top right and the
 * person's round avatar with their full name and handle. Email and phone are
 * not repeated here: they live once, in the contact group below.
 */
export function ProfileHeader({ user, onSettings }: { user: User; onSettings: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
  return (
    <NightHeader
      title={user.first_name}
      subtitle={t("profile.headerSubtitle")}
      right={
        <NightIconButton icon="settings-outline" accessibilityLabel={t("profile.settings")} onPress={onSettings} />
      }
    >
      <View style={styles.person}>
        <Avatar name={fullName} size={56} tone="night" />
        <View style={styles.personText}>
          <Text style={styles.name} numberOfLines={1}>
            {fullName}
          </Text>
          {!!user.username && (
            <Text style={styles.handle} numberOfLines={1}>
              @{user.username}
            </Text>
          )}
        </View>
      </View>
    </NightHeader>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    person: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    personText: {
      flex: 1,
      gap: 2,
    },
    name: {
      ...textStyles.labelMedium,
      color: c.onNight,
    },
    handle: {
      ...textStyles.paragraphSmall,
      color: c.onNightMuted,
    },
  });
