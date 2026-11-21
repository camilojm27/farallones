import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, Sheet, useToast } from "../ui";
import { Icon } from "../ui/Icon";
import { ChoiceChips, FormField, SheetError, TextField, serverMessage } from "./FormBits";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useCreateVehicle, useDeleteVehicle } from "../../hooks/useProfile";
import { vehicleTypeLabel } from "../../utils/labels";
import { vehicleDetail } from "../../utils/profile";
import type { UserVehicle, VehicleType } from "../../types";
import type { ThemeTokens } from "../../theme";

const VEHICLE_TYPES: VehicleType[] = ["car", "motorcycle", "van", "suv", "pickup"];

/** A saved vehicle: what it is and how to delete it (confirmed in a sheet). */
export function VehicleSheet({ vehicle, onClose }: { vehicle: UserVehicle | null; onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const remove = useDeleteVehicle();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!vehicle) return null;

  const destroy = async () => {
    setConfirmDelete(false);
    try {
      await remove.mutateAsync(vehicle.id);
      toast.show(t("profile.vehicleDeleted"));
      onClose();
    } catch {
      toast.show(t("profile.deleteError"));
    }
  };

  return (
    <Sheet visible onClose={onClose} title={vehicle.plate}>
      <View style={styles.body}>
        <Text style={styles.text}>{vehicleDetail(vehicle)}</Text>
        <Button
          title={t("profile.deleteVehicle")}
          variant="ghost"
          size="medium"
          textStyle={styles.dangerText}
          onPress={() => setConfirmDelete(true)}
        />
      </View>
      <ConfirmSheet
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t("profile.deleteVehicleTitle")}
        message={t("profile.deleteVehicleMessage", { plate: vehicle.plate })}
        confirmLabel={t("profile.deleteVehicle")}
        confirmVariant="danger"
        onConfirm={destroy}
      />
    </Sheet>
  );
}

/** Adds a vehicle: plate, kind as chips, passengers, and the optional details. */
export function AddVehicleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const create = useCreateVehicle();
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("car");
  const [capacity, setCapacity] = useState("4");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [errors, setErrors] = useState<{ plate?: string; capacity?: string; server?: string }>({});

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 40 }, (_, i) => String(currentYear - i));

  const reset = () => {
    setPlate("");
    setColor("");
    setVehicleType("car");
    setCapacity("4");
    setMake("");
    setModel("");
    setYear("");
    setErrors({});
  };

  const submit = async () => {
    const capacityInt = parseInt(capacity, 10);
    const next = {
      plate: plate.trim() ? undefined : t("profile.plateRequired"),
      capacity: capacityInt >= 1 ? undefined : t("profile.invalidCapacityMessage"),
    };
    setErrors(next);
    if (next.plate || next.capacity) return;
    try {
      await create.mutateAsync({
        plate: plate.trim().toUpperCase(),
        color: color.trim() || null,
        vehicle_type: vehicleType,
        capacity: capacityInt,
        make: make.trim() || null,
        model: model.trim() || null,
        year: year ? parseInt(year, 10) : null,
      });
      toast.show(t("profile.vehicleSaved"));
      reset();
      onClose();
    } catch (err) {
      setErrors({ server: serverMessage(err, t("profile.saveError")) });
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.newVehicle")}>
      <View style={styles.body}>
        <FormField label={t("profile.plate")} error={errors.plate}>
          <TextField
            value={plate}
            onChangeText={setPlate}
            autoCapitalize="characters"
            placeholder="ABC12D"
            maxLength={16}
            invalid={!!errors.plate}
            accessibilityLabel={t("profile.plate")}
          />
        </FormField>
        <FormField label={t("profile.type")}>
          <ChoiceChips
            label={t("profile.type")}
            options={VEHICLE_TYPES.map((key) => ({ key, label: vehicleTypeLabel(key) }))}
            value={vehicleType}
            onChange={setVehicleType}
          />
        </FormField>
        <FormField label={t("profile.capacityPassengers")} error={errors.capacity}>
          <TextField
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="number-pad"
            invalid={!!errors.capacity}
            accessibilityLabel={t("profile.capacityPassengers")}
          />
        </FormField>
        <FormField label={t("profile.make")}>
          <TextField value={make} onChangeText={setMake} accessibilityLabel={t("profile.make")} />
        </FormField>
        <FormField label={t("profile.model")}>
          <TextField value={model} onChangeText={setModel} accessibilityLabel={t("profile.model")} />
        </FormField>
        <FormField label={t("profile.year")}>
          <Pressable
            onPress={() => setYearPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t("profile.year")}: ${year || t("profile.selectYear")}`}
            style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
          >
            <Text style={[styles.pickerText, !year && styles.pickerPlaceholder]}>
              {year || t("profile.selectYear")}
            </Text>
            <Icon name="chevron-down" size={18} color={c.textPrimary} />
          </Pressable>
        </FormField>
        <FormField label={t("profile.color")}>
          <TextField value={color} onChangeText={setColor} accessibilityLabel={t("profile.color")} />
        </FormField>
        <SheetError message={errors.server} />
        <Button title={t("profile.saveVehicle")} onPress={submit} loading={create.isPending} />
      </View>

      <Sheet visible={yearPickerOpen} onClose={() => setYearPickerOpen(false)} title={t("profile.vehicleYear")}>
        <View style={styles.options}>
          {yearOptions.map((option) => (
            <Pressable
              key={option}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityState={{ selected: year === option }}
              onPress={() => {
                setYear(option);
                setYearPickerOpen(false);
              }}
            >
              <Text style={styles.optionText}>{option}</Text>
              {year === option && <Icon name="checkmark" size={20} color={c.brandStrong} />}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    body: {
      gap: spacing.lg,
      paddingBottom: spacing.lg,
    },
    text: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    dangerText: {
      color: c.dangerText,
    },
    picker: {
      minHeight: 56,
      borderRadius: radii.field,
      borderWidth: 1.5,
      borderColor: c.inputBorder,
      backgroundColor: c.inputBackground,
      paddingHorizontal: spacing.lg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    pickerText: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    pickerPlaceholder: {
      color: c.inputPlaceholder,
    },
    pressed: {
      backgroundColor: c.surfaceMuted,
    },
    options: {
      paddingBottom: spacing.lg,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: 56,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    optionText: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
  });
