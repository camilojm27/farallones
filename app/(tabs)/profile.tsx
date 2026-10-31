import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import React, { useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AuthContext, User } from "../../context/AuthContext";
import { logout, loadUser, updateUser } from "../../services/AuthService";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";
import { Button, Avatar, Badge, Sheet } from "../../components/ui";
import { DynamicProfileField } from "../../components/DynamicProfileField";
import { CountrySelector } from "../../components/CountrySelector";
import { flagEmoji, findCountry } from "../../constants/countries";
import {
  useProfileData,
  useUpdateProfileData,
  useDeleteProfileField,
  useIdentityDocuments,
  useCreateIdentityDocument,
  useDeleteIdentityDocument,
  useSetPrimaryIdentityDocument,
  useVehicles,
  useCreateVehicle,
  useDeleteVehicle,
} from "../../hooks/useProfile";
import type {
  IdentityDocument,
  ProfileFieldDefinition,
  RegistrationRequirement,
  UserVehicle,
  VehicleType,
} from "../../types";
import { vehicleTypeLabel, countryName } from "../../utils/labels";
import i18n from "../../i18n";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";
import { useTabBarClearance } from "../../hooks/useTabBarClearance";

const VEHICLE_TYPE_VALUES: VehicleType[] = ["car", "motorcycle", "van", "suv", "pickup"];

function humanizeLabel(key: string): string {
  return key
    .replace(/^profile\.fields\./, "")
    .replace(/\.label$/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatValue(value: unknown): string {
  const notSet = i18n.t("profile.undefined");
  if (value === null || value === undefined || value === "") return notSet;
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => `${humanizeLabel(k)}: ${String(v)}`)
      .join("\n") || notSet;
  }
  return String(value);
}

function defToRequirement(def: ProfileFieldDefinition, value: unknown): RegistrationRequirement {
  const rules = def.validation_rules ?? {};
  const enumOpts = (rules as { enum?: unknown }).enum;
  return {
    type: "global",
    field_key: def.field_key,
    custom_field_id: null,
    label: humanizeLabel(def.i18n_label_key ?? def.field_key),
    is_required: false,
    verification_level: "self_declared",
    display_order: 0,
    constraints: {},
    data_type: def.data_type,
    options: def.data_type === "enum" && Array.isArray(enumOpts) ? (enumOpts as string[]) : null,
    is_pii: def.is_pii,
    validation_rules: rules,
    already_satisfied: value !== null && value !== undefined && value !== "",
    current_value: value,
  };
}

export default function Profile() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const profileQuery = useProfileData();
  const documentsQuery = useIdentityDocuments();
  const vehiclesQuery = useVehicles();

  const [editingField, setEditingField] = useState<ProfileFieldDefinition | null>(null);
  const [addDocumentOpen, setAddDocumentOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editModalKey, setEditModalKey] = useState(0);

  const isLoading = profileQuery.isLoading || documentsQuery.isLoading || vehiclesQuery.isLoading;

  const handleRefresh = () => {
    profileQuery.refetch();
    documentsQuery.refetch();
    vehiclesQuery.refetch();
  };

  const handleLogout = async () => {
    Alert.alert(t("profile.logoutTitle"), t("profile.logoutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.logoutTitle"),
        style: "destructive",
        onPress: async () => {
          await logout();
          setUser(null);
          router.replace("/login");
        },
      },
    ]);
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={c.brand} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarClearance }]}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={handleRefresh} tintColor={c.brand} />
      }
    >
      <ProfileHeader user={user} />

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={c.brand} />
        </View>
      ) : (
        <>
          <PersonalDataSection
            definitions={profileQuery.data?.definitions ?? []}
            values={profileQuery.data?.data ?? {}}
            onEdit={(def) => setEditingField(def)}
          />

          <IdentityDocumentsSection
            documents={documentsQuery.data ?? []}
            onAdd={() => setAddDocumentOpen(true)}
            userCountry={user.country_code ?? "CO"}
          />

          <VehiclesSection
            vehicles={vehiclesQuery.data ?? []}
            onAdd={() => setAddVehicleOpen(true)}
          />
        </>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("profile.account")}</Text>
        <View style={styles.card}>
          <AccountRow icon="create-outline" label={t("profile.editProfile")} onPress={() => { setIsEditModalVisible(true); setEditModalKey((k) => k + 1); }} />
          <AccountRow icon="log-out-outline" label={t("profile.logout")} onPress={handleLogout} destructive />
        </View>
        <Text style={styles.deleteHint}>{t("profile.deleteHint")}</Text>
      </View>

      <ProfileFieldEditor
        key={editingField?.field_key ?? '_none'}
        definition={editingField}
        currentValue={editingField ? profileQuery.data?.data?.[editingField.field_key] : null}
        onClose={() => setEditingField(null)}
      />

      <AddIdentityDocumentSheet
        visible={addDocumentOpen}
        onClose={() => setAddDocumentOpen(false)}
        defaultCountry={user.country_code ?? "CO"}
      />

      <AddVehicleSheet
        visible={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
      />

      <EditProfileModal
        key={editModalKey}
        visible={isEditModalVisible}
        onClose={() => setIsEditModalVisible(false)}
        onSaved={async () => {
          const updated = await loadUser();
          setUser(updated);
        }}
        user={user}
      />
    </ScrollView>
  );
}

function ProfileHeader({ user }: { user: User }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.header}>
      <Avatar name={`${user.first_name} ${user.last_name}`} size={88} style={styles.avatar} />
      <Text style={styles.userName}>
        {user.first_name} {user.last_name}
      </Text>
      {user.username ? <Text style={styles.userUsername}>@{user.username}</Text> : null}
      <View style={styles.headerMeta}>
        {user.phone_number ? (
          <View style={styles.metaChip}>
            <Ionicons name="call-outline" size={12} color={c.onBrand} />
            <Text style={styles.metaChipText}>{user.phone_number}</Text>
          </View>
        ) : null}
        {user.country_code ? (
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>
              {flagEmoji(user.country_code)} {countryName(user.country_code, findCountry(user.country_code)?.name)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function PersonalDataSection({
  definitions,
  values,
  onEdit,
}: {
  definitions: ProfileFieldDefinition[];
  values: Record<string, unknown>;
  onEdit: (def: ProfileFieldDefinition) => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const sorted = useMemo(
    () => [...definitions].sort((a, b) => a.field_key.localeCompare(b.field_key)),
    [definitions],
  );

  if (definitions.length === 0) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("profile.personalData")}</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t("profile.noCatalog")}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t("profile.personalData")}</Text>
      <View style={styles.card}>
        {sorted.map((def, idx) => {
          const value = values[def.field_key];
          const hasValue = value !== null && value !== undefined && value !== "";
          return (
            <TouchableOpacity
              key={def.field_key}
              onPress={() => onEdit(def)}
              activeOpacity={0.7}
              style={[styles.row, idx < sorted.length - 1 && styles.rowDivider]}
            >
              <View style={styles.rowText}>
                <View style={styles.rowLabelLine}>
                  <Text style={styles.rowLabel}>{humanizeLabel(def.i18n_label_key ?? def.field_key)}</Text>
                  {def.is_pii ? (
                    <Ionicons name="lock-closed" size={11} color={c.brand} />
                  ) : null}
                </View>
                <Text style={[styles.rowValue, !hasValue && styles.rowValueMuted]} numberOfLines={2}>
                  {hasValue ? formatValue(value) : t("profile.undefined")}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={c.textSecondary} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function IdentityDocumentsSection({
  documents,
  onAdd,
  userCountry,
}: {
  documents: IdentityDocument[];
  onAdd: () => void;
  userCountry: string;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const setPrimary = useSetPrimaryIdentityDocument();
  const removeDoc = useDeleteIdentityDocument();

  const handleDelete = (doc: IdentityDocument) => {
    Alert.alert(
      t("profile.deleteDocTitle"),
      t("profile.deleteDocMessage", { type: doc.document_type, number: doc.document_number }),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("profile.delete"), style: "destructive", onPress: () => removeDoc.mutate(doc.id) },
      ],
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t("profile.identityDocs")}</Text>
        <TouchableOpacity onPress={onAdd}>
          <Text style={styles.addLink}>{t("profile.add")}</Text>
        </TouchableOpacity>
      </View>
      {documents.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="card-outline" size={24} color={c.textSecondary} />
          <Text style={styles.emptyText}>{t("profile.noDocs")}</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {documents.map((doc, idx) => (
            <View key={doc.id} style={[styles.row, idx < documents.length - 1 && styles.rowDivider]}>
              <View style={styles.rowText}>
                <View style={styles.rowLabelLine}>
                  <Text style={styles.rowLabel}>
                    {doc.country_code} · {doc.document_type}
                  </Text>
                  {doc.is_primary ? <Badge label={t("profile.primary")} variant="success" /> : null}
                  {doc.verified_at ? <Badge label={t("profile.verified")} variant="info" /> : null}
                </View>
                <Text style={styles.rowValue}>{doc.document_number}</Text>
              </View>
              <View style={styles.rowActions}>
                {!doc.is_primary ? (
                  <TouchableOpacity onPress={() => setPrimary.mutate(doc.id)} style={styles.iconButton}>
                    <Ionicons name="star-outline" size={18} color={c.highlight} />
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => handleDelete(doc)} style={styles.iconButton}>
                  <Ionicons name="trash-outline" size={18} color={c.dangerText} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function VehiclesSection({
  vehicles,
  onAdd,
}: {
  vehicles: UserVehicle[];
  onAdd: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const removeVehicle = useDeleteVehicle();

  const handleDelete = (vehicle: UserVehicle) => {
    Alert.alert(
      t("profile.deleteVehicleTitle"),
      t("profile.deleteVehicleMessage", { plate: vehicle.plate }),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("profile.delete"), style: "destructive", onPress: () => removeVehicle.mutate(vehicle.id) },
      ],
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t("profile.vehicles")}</Text>
        <TouchableOpacity onPress={onAdd}>
          <Text style={styles.addLink}>{t("profile.add")}</Text>
        </TouchableOpacity>
      </View>
      {vehicles.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="car-outline" size={24} color={c.textSecondary} />
          <Text style={styles.emptyText}>{t("profile.noVehicles")}</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {vehicles.map((vehicle, idx) => {
            const typeLabel = vehicleTypeLabel(vehicle.vehicle_type);
            return (
              <View key={vehicle.id} style={[styles.row, idx < vehicles.length - 1 && styles.rowDivider]}>
                <View style={styles.rowText}>
                  <View style={styles.rowLabelLine}>
                    <Text style={styles.rowLabel}>{vehicle.plate}</Text>
                    <Badge label={typeLabel} variant="info" />
                  </View>
                  <Text style={styles.rowValue}>
                    {[vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" · ") || t("profile.seatsCount", { count: vehicle.capacity })}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(vehicle)} style={styles.iconButton}>
                  <Ionicons name="trash-outline" size={18} color={c.dangerText} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function ProfileFieldEditor({
  definition,
  currentValue,
  onClose,
}: {
  definition: ProfileFieldDefinition | null;
  currentValue: unknown;
  onClose: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const update = useUpdateProfileData();
  const remove = useDeleteProfileField();
  const [value, setValue] = useState<unknown>(currentValue);

  if (!definition) return null;

  const handleSave = async () => {
    try {
      await update.mutateAsync({ [definition.field_key]: value });
      onClose();
    } catch (err: any) {
      Alert.alert(t("profile.saveError"), err?.response?.data?.message ?? t("profile.tryAgain"));
    }
  };

  const handleClear = () => {
    Alert.alert(t("profile.clearTitle"), t("profile.clearMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.clear"),
        style: "destructive",
        onPress: async () => {
          await remove.mutateAsync(definition.field_key);
          onClose();
        },
      },
    ]);
  };

  return (
    <Sheet visible={!!definition} onClose={onClose} title={humanizeLabel(definition.i18n_label_key ?? definition.field_key)}>
      <View style={styles.sheetBody}>
        <DynamicProfileField
          requirement={defToRequirement(definition, currentValue)}
          value={value as never}
          onChange={(next) => setValue(next)}
        />
        <Button title={t("profile.save")} variant="secondary" onPress={handleSave} loading={update.isPending} />
        {currentValue !== null && currentValue !== undefined && currentValue !== "" ? (
          <Button
            title={t("profile.clearTitle")}
            variant="ghost"
            onPress={handleClear}
            style={{ marginTop: spacing.sm }}
          />
        ) : null}
      </View>
    </Sheet>
  );
}

function AddIdentityDocumentSheet({
  visible,
  onClose,
  defaultCountry,
}: {
  visible: boolean;
  onClose: () => void;
  defaultCountry: string;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const create = useCreateIdentityDocument();
  const [country, setCountry] = useState(defaultCountry);
  const [docType, setDocType] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [makePrimary, setMakePrimary] = useState(false);

  const handleSubmit = async () => {
    if (!country.trim() || !docType.trim() || !docNumber.trim()) {
      Alert.alert(t("profile.incompleteTitle"), t("profile.docIncompleteMessage"));
      return;
    }
    try {
      await create.mutateAsync({
        country_code: country.trim().toUpperCase(),
        document_type: docType.trim().toUpperCase(),
        document_number: docNumber.trim(),
        is_primary: makePrimary,
      });
      setCountry(defaultCountry);
      setDocType("");
      setDocNumber("");
      setMakePrimary(false);
      onClose();
    } catch (err: any) {
      Alert.alert(t("profile.saveError"), err?.response?.data?.message ?? t("profile.tryAgain"));
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.newDoc")}>
      <View style={styles.sheetBody}>
        <FormField label={t("profile.country")}>
          <CountrySelector value={country} onChange={setCountry} />
        </FormField>
        <FormField label={t("profile.docTypeLabel")}>
          <TextInput
            style={styles.input}
            value={docType}
            onChangeText={setDocType}
            autoCapitalize="characters"
            maxLength={16}
          />
        </FormField>
        <FormField label={t("profile.number")}>
          <TextInput
            style={styles.input}
            value={docNumber}
            onChangeText={setDocNumber}
            keyboardType="default"
          />
        </FormField>
        <TouchableOpacity onPress={() => setMakePrimary((v) => !v)} style={styles.checkboxRow}>
          <Ionicons
            name={makePrimary ? "checkbox" : "square-outline"}
            size={20}
            color={makePrimary ? c.brand : c.textSecondary}
          />
          <Text style={styles.checkboxLabel}>{t("profile.markPrimary")}</Text>
        </TouchableOpacity>
        <Button title={t("profile.saveDoc")} variant="secondary" onPress={handleSubmit} loading={create.isPending} />
      </View>
    </Sheet>
  );
}

function AddVehicleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const create = useCreateVehicle();
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("car");
  const [capacity, setCapacity] = useState("4");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [yearPickerOpen, setYearPickerOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 40 }, (_, i) => currentYear - i);

  const reset = () => {
    setPlate("");
    setColor("");
    setVehicleType("car");
    setCapacity("4");
    setMake("");
    setModel("");
    setYear("");
  };

  const handleSubmit = async () => {
    if (!plate.trim()) {
      Alert.alert(t("profile.incompleteTitle"), t("profile.plateRequired"));
      return;
    }
    const capacityInt = parseInt(capacity, 10);
    if (!capacityInt || capacityInt < 1) {
      Alert.alert(t("profile.invalidCapacityTitle"), t("profile.invalidCapacityMessage"));
      return;
    }
    try {
      await create.mutateAsync({
        plate: plate.trim().toUpperCase(),
        color: color.trim() || null,
        vehicle_type: vehicleType,
        capacity: capacityInt,
        make: make.trim() || null,
        model: model.trim() || null,
        year: year.trim() ? parseInt(year, 10) : null,
      });
      reset();
      onClose();
    } catch (err: any) {
      const status = err?.response?.status;
      const message =
        status === 422
          ? Object.values(err.response.data?.errors ?? {}).flat().join("\n") || t("profile.invalidData")
          : err?.response?.data?.message ?? t("profile.tryAgain");
      Alert.alert(t("profile.saveError"), message);
    }
  };

  const typeLabel = vehicleTypeLabel(vehicleType);

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.newVehicle")}>
      <View style={styles.sheetBody}>
        <FormField label={t("profile.plate")}>
          <TextInput
            style={styles.input}
            value={plate}
            onChangeText={setPlate}
            autoCapitalize="characters"
            placeholder="ABC12D"
            placeholderTextColor={c.textSecondary}
            maxLength={16}
          />
        </FormField>
        <FormField label={t("profile.type")}>
          <TouchableOpacity
            onPress={() => setTypePickerOpen(true)}
            activeOpacity={0.7}
            style={[styles.input, styles.pickerRow]}
          >
            <Text style={styles.pickerText}>{typeLabel}</Text>
            <Ionicons name="chevron-down" size={16} color={c.textSecondary} />
          </TouchableOpacity>
        </FormField>
        <FormField label={t("profile.capacityPassengers")}>
          <TextInput
            style={styles.input}
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="number-pad"
          />
        </FormField>
        <FormField label={t("profile.color")}>
          <TextInput style={styles.input} value={color} onChangeText={setColor} />
        </FormField>
        <FormField label={t("profile.make")}>
          <TextInput style={styles.input} value={make} onChangeText={setMake} />
        </FormField>
        <FormField label={t("profile.model")}>
          <TextInput style={styles.input} value={model} onChangeText={setModel} />
        </FormField>
        <FormField label={t("profile.year")}>
          <TouchableOpacity
            onPress={() => setYearPickerOpen(true)}
            activeOpacity={0.7}
            style={[styles.input, styles.pickerRow]}
          >
            <Text style={[styles.pickerText, !year && styles.pickerPlaceholder]}>
              {year || t("profile.selectYear")}
            </Text>
            <Ionicons name="chevron-down" size={16} color={c.textSecondary} />
          </TouchableOpacity>
        </FormField>
        <Button title={t("profile.saveVehicle")} variant="secondary" onPress={handleSubmit} loading={create.isPending} />
      </View>

      <Sheet visible={typePickerOpen} onClose={() => setTypePickerOpen(false)} title={t("profile.vehicleType")}>
        <View style={styles.sheetBody}>
          {VEHICLE_TYPE_VALUES.map((value) => (
            <TouchableOpacity
              key={value}
              style={styles.option}
              onPress={() => {
                setVehicleType(value);
                setTypePickerOpen(false);
              }}
            >
              <Text style={styles.optionText}>{vehicleTypeLabel(value)}</Text>
              {vehicleType === value ? (
                <Ionicons name="checkmark" size={18} color={c.brand} />
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </Sheet>

      <Sheet visible={yearPickerOpen} onClose={() => setYearPickerOpen(false)} title={t("profile.vehicleYear")}>
        <View style={styles.sheetBody}>
          {yearOptions.map((y) => {
            const label = String(y);
            return (
              <TouchableOpacity
                key={y}
                style={styles.option}
                onPress={() => {
                  setYear(label);
                  setYearPickerOpen(false);
                }}
              >
                <Text style={styles.optionText}>{label}</Text>
                {year === label ? (
                  <Ionicons name="checkmark" size={18} color={c.brand} />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </Sheet>
    </Sheet>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.formField}>
      <Text style={styles.formLabel}>{label}</Text>
      {children}
    </View>
  );
}

function AccountRow({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.row}>
      <Ionicons
        name={icon}
        size={18}
        color={destructive ? c.danger : c.textPrimary}
        style={{ marginRight: spacing.md }}
      />
      <Text style={[styles.rowLabel, destructive && { color: c.dangerText }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={c.textSecondary} />
    </TouchableOpacity>
  );
}

function EditProfileModal({
  visible,
  onClose,
  onSaved,
  user,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  user: User;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [firstName, setFirstName] = useState(user.first_name || "");
  const [lastName, setLastName] = useState(user.last_name || "");
  const [username, setUsername] = useState(user.username || "");
  const [phoneNumber, setPhoneNumber] = useState(user.phone_number || "");
  const [email, setEmail] = useState(user.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [editError, setEditError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleUpdate = async () => {
    setEditError("");
    setIsLoading(true);
    try {
      if (newPassword) {
        if (newPassword.length < 8) {
          setEditError(t("profile.passwordMin"));
          return;
        }
        if (newPassword !== confirmPassword) {
          setEditError(t("profile.passwordsMismatch"));
          return;
        }
        if (!currentPassword) {
          setEditError(t("profile.currentPasswordRequired"));
          return;
        }
      }

      const payload: Record<string, unknown> = {
        first_name: firstName,
        last_name: lastName,
        username: username || null,
        email,
        phone_number: phoneNumber || null,
      };
      if (newPassword && currentPassword) {
        payload.current_password = currentPassword;
        payload.password = newPassword;
        payload.password_confirmation = confirmPassword;
      }

      await updateUser(payload);
      await onSaved();
      onClose();
    } catch (err: any) {
      if (err.response?.status === 422) {
        const errors = err.response.data.errors || err.response.data.message;
        setEditError(
          typeof errors === "object"
            ? Object.values(errors).flat().join("\n")
            : String(errors),
        );
      } else {
        setEditError(err.response?.data?.message ?? t("profile.genericError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("profile.editProfile")}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={26} color={c.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {editError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{editError}</Text>
              </View>
            ) : null}
            <FormField label={t("profile.firstName")}>
              <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />
            </FormField>
            <FormField label={t("profile.lastName")}>
              <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />
            </FormField>
            <FormField label={t("profile.username")}>
              <TextInput style={styles.input} value={username} onChangeText={setUsername} autoCapitalize="none" />
            </FormField>
            <FormField label={t("profile.email")}>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label={t("profile.phoneE164")}>
              <TextInput
                style={styles.input}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                placeholder="+573000000000"
                placeholderTextColor={c.textSecondary}
              />
            </FormField>
            <Text style={styles.modalSection}>{t("profile.changePassword")}</Text>
            <FormField label={t("profile.currentPassword")}>
              <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
            </FormField>
            <FormField label={t("profile.newPassword")}>
              <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            </FormField>
            <FormField label={t("profile.confirmPassword")}>
              <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            </FormField>
            <Button title={t("profile.saveChanges")} variant="secondary" loading={isLoading} onPress={handleUpdate} />
            <Button title={t("common.cancel")} variant="ghost" onPress={onClose} style={{ marginTop: spacing.sm }} />
            <View style={{ height: spacing["2xl"] }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
  },
  loading: {
    paddingVertical: spacing.xl,
    alignItems: "center",
  },
  header: {
    backgroundColor: c.brand,
    paddingTop: spacing["3xl"] + 12,
    paddingBottom: spacing["2xl"],
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  avatar: {
    marginBottom: spacing.md,
    borderWidth: 3,
    borderColor: c.background,
  },
  userName: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: c.onBrand,
  },
  userUsername: {
    fontSize: typography.sizes.sm,
    color: c.onImageMuted,
    fontWeight: typography.weights.medium,
    marginTop: 2,
  },
  headerMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: c.borderOnBrand,
  },
  metaChipText: {
    color: c.onBrand,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  addLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: c.brand,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabelLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  rowLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.textPrimary,
  },
  rowValue: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    marginTop: 2,
  },
  rowValueMuted: {
    fontStyle: "italic",
  },
  rowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconButton: {
    padding: spacing.xs,
  },
  emptyCard: {
    backgroundColor: c.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
    textAlign: "center",
  },
  deleteHint: {
    marginTop: spacing.md,
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    textAlign: "center",
  },
  sheetBody: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  formField: {
    gap: 6,
  },
  formLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  checkboxLabel: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerText: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  pickerPlaceholder: {
    color: c.textSecondary,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  optionText: {
    fontSize: typography.sizes.base,
    color: c.textPrimary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: c.scrim,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: c.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "92%",
    paddingTop: spacing.lg,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: c.textPrimary,
  },
  modalBody: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  modalSection: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.brand,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  errorContainer: {
    backgroundColor: c.dangerSubtle,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    color: c.dangerText,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
});
