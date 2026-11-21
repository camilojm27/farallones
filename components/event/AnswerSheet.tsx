import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { ListItem, Sheet } from "../ui";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";

export type AnswerStatus = "going" | "maybe" | "not_going";

/** "Change my answer": the three replies, the current one marked. */
export function AnswerSheet({
  visible,
  onClose,
  current,
  disabled,
  onAnswer,
}: {
  visible: boolean;
  onClose: () => void;
  current: string | undefined;
  disabled: boolean;
  /** Called only when the choice differs from the current answer. */
  onAnswer: (status: AnswerStatus) => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const options: [AnswerStatus, string][] = [
    ["going", t("event.segGoing")],
    ["maybe", t("event.segMaybe")],
    ["not_going", t("event.segNotGoing")],
  ];

  return (
    <Sheet visible={visible} onClose={onClose} title={t("event.goingQuestion")}>
      {options.map(([value, label], index) => {
        const selected = current === value;
        return (
          <ListItem
            key={value}
            title={label}
            divider={index < options.length - 1}
            disabled={disabled}
            trailing={
              <Icon
                name={selected ? "radio-button-on" : "radio-button-off"}
                size={22}
                color={selected ? c.brand : c.borderStrong}
              />
            }
            onPress={() => {
              onClose();
              if (!selected) onAnswer(value);
            }}
          />
        );
      })}
      <View style={{ height: spacing.xl }} />
    </Sheet>
  );
}
