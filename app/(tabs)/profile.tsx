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
import { AuthContext, User } from "../../context/AuthContext";
import { logout, loadUser, updateUser } from "../../services/AuthService";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/Colors";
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

const VEHICLE_TYPES: { value: VehicleType; label: string }[] = [
  { value: "car", label: "Carro" },
  { value: "motorcycle", label: "Moto" },
  { value: "van", label: "Van" },
  { value: "suv", label: "SUV" },
  { value: "pickup", label: "Camioneta" },
];

function humanizeLabel(key: string): string {
  return key
    .replace(/^profile\.fields\./, "")
    .replace(/\.label$/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Sin definir";
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => `${humanizeLabel(k)}: ${String(v)}`)
      .join("\n") || "Sin definir";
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
  const { user, setUser } = useContext(AuthContext);
  const profileQuery = useProfileData();
  const documentsQuery = useIdentityDocuments();
  const vehiclesQuery = useVehicles();

  const [editingField, setEditingField] = useState<ProfileFieldDefinition | null>(null);
  const [addDocumentOpen, setAddDocumentOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);

  const isLoading = profileQuery.isLoading || documentsQuery.isLoading || vehiclesQuery.isLoading;

  const handleRefresh = () => {
    profileQuery.refetch();
    documentsQuery.refetch();
    vehiclesQuery.refetch();
  };

  const handleLogout = async () => {
    Alert.alert("Cerrar Sesión", "¿Estás seguro que deseas cerrar sesión?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Cerrar Sesión",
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
        <ActivityIndicator size="large" color={colors.mountainPurple} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={handleRefresh} tintColor={colors.mountainPurple} />
      }
    >
      <ProfileHeader user={user} />

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={colors.mountainPurple} />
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
        <Text style={styles.sectionTitle}>Cuenta</Text>
        <View style={styles.card}>
          <AccountRow icon="create-outline" label="Editar perfil" onPress={() => setIsEditModalVisible(true)} />
          <AccountRow icon="log-out-outline" label="Cerrar sesión" onPress={handleLogout} destructive />
        </View>
        <Text style={styles.deleteHint}>
          ¿Quieres eliminar tu cuenta? Contacta al equipo de soporte por ahora.
        </Text>
      </View>

      <ProfileFieldEditor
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
            <Ionicons name="call-outline" size={12} color={colors.white} />
            <Text style={styles.metaChipText}>{user.phone_number}</Text>
          </View>
        ) : null}
        {user.country_code ? (
          <View style={styles.metaChip}>
            <Text style={styles.metaChipText}>
              {flagEmoji(user.country_code)} {findCountry(user.country_code)?.name ?? user.country_code}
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
  if (definitions.length === 0) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Datos personales</Text>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No hay campos del catálogo disponibles para tu país.
          </Text>
        </View>
      </View>
    );
  }

  const sorted = useMemo(
    () => [...definitions].sort((a, b) => a.field_key.localeCompare(b.field_key)),
    [definitions],
  );

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Datos personales</Text>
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
                    <Ionicons name="lock-closed" size={11} color={colors.mountainPurple} />
                  ) : null}
                </View>
                <Text style={[styles.rowValue, !hasValue && styles.rowValueMuted]} numberOfLines={2}>
                  {hasValue ? formatValue(value) : "Sin definir"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.gray} />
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
  const setPrimary = useSetPrimaryIdentityDocument();
  const removeDoc = useDeleteIdentityDocument();

  const handleDelete = (doc: IdentityDocument) => {
    Alert.alert("Eliminar documento", `¿Eliminar ${doc.document_type} ${doc.document_number}?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => removeDoc.mutate(doc.id) },
    ]);
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Documentos de identidad</Text>
        <TouchableOpacity onPress={onAdd}>
          <Text style={styles.addLink}>+ Agregar</Text>
        </TouchableOpacity>
      </View>
      {documents.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="card-outline" size={24} color={colors.gray} />
          <Text style={styles.emptyText}>
            Agrega tu cédula o pasaporte para inscribirte a eventos que lo requieran.
          </Text>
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
                  {doc.is_primary ? <Badge label="Principal" variant="success" /> : null}
                  {doc.verified_at ? <Badge label="Verificado" variant="info" /> : null}
                </View>
                <Text style={styles.rowValue}>{doc.document_number}</Text>
              </View>
              <View style={styles.rowActions}>
                {!doc.is_primary ? (
                  <TouchableOpacity onPress={() => setPrimary.mutate(doc.id)} style={styles.iconButton}>
                    <Ionicons name="star-outline" size={18} color={colors.dawnYellow} />
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => handleDelete(doc)} style={styles.iconButton}>
                  <Ionicons name="trash-outline" size={18} color={colors.adventureCoral} />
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
  const removeVehicle = useDeleteVehicle();

  const handleDelete = (vehicle: UserVehicle) => {
    Alert.alert("Eliminar vehículo", `¿Eliminar ${vehicle.plate}?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Eliminar", style: "destructive", onPress: () => removeVehicle.mutate(vehicle.id) },
    ]);
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Vehículos</Text>
        <TouchableOpacity onPress={onAdd}>
          <Text style={styles.addLink}>+ Agregar</Text>
        </TouchableOpacity>
      </View>
      {vehicles.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="car-outline" size={24} color={colors.gray} />
          <Text style={styles.emptyText}>
            Aún no has registrado un vehículo. Agrega uno para coordinar transporte en eventos.
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          {vehicles.map((vehicle, idx) => {
            const typeLabel = VEHICLE_TYPES.find((t) => t.value === vehicle.vehicle_type)?.label ?? vehicle.vehicle_type;
            return (
              <View key={vehicle.id} style={[styles.row, idx < vehicles.length - 1 && styles.rowDivider]}>
                <View style={styles.rowText}>
                  <View style={styles.rowLabelLine}>
                    <Text style={styles.rowLabel}>{vehicle.plate}</Text>
                    <Badge label={typeLabel} variant="info" />
                  </View>
                  <Text style={styles.rowValue}>
                    {[vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" · ") || `${vehicle.capacity} asientos`}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(vehicle)} style={styles.iconButton}>
                  <Ionicons name="trash-outline" size={18} color={colors.adventureCoral} />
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
  const update = useUpdateProfileData();
  const remove = useDeleteProfileField();
  const [value, setValue] = useState<unknown>(currentValue);

  React.useEffect(() => {
    setValue(currentValue);
  }, [currentValue, definition?.field_key]);

  if (!definition) return null;

  const handleSave = async () => {
    try {
      await update.mutateAsync({ [definition.field_key]: value });
      onClose();
    } catch (err: any) {
      Alert.alert("No se pudo guardar", err?.response?.data?.message ?? "Intenta de nuevo.");
    }
  };

  const handleClear = () => {
    Alert.alert("Borrar valor", "¿Eliminar este dato de tu perfil?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Borrar",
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
        <Button title="Guardar" variant="secondary" onPress={handleSave} loading={update.isPending} />
        {currentValue !== null && currentValue !== undefined && currentValue !== "" ? (
          <Button
            title="Borrar valor"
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
  const create = useCreateIdentityDocument();
  const [country, setCountry] = useState(defaultCountry);
  const [docType, setDocType] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [makePrimary, setMakePrimary] = useState(false);

  const handleSubmit = async () => {
    if (!country.trim() || !docType.trim() || !docNumber.trim()) {
      Alert.alert("Datos incompletos", "País, tipo y número son obligatorios.");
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
      Alert.alert("No se pudo guardar", err?.response?.data?.message ?? "Intenta de nuevo.");
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Nuevo documento">
      <View style={styles.sheetBody}>
        <FormField label="País">
          <CountrySelector value={country} onChange={setCountry} />
        </FormField>
        <FormField label="Tipo (ej. CC, CE, Pasaporte)">
          <TextInput
            style={styles.input}
            value={docType}
            onChangeText={setDocType}
            autoCapitalize="characters"
            maxLength={16}
          />
        </FormField>
        <FormField label="Número">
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
            color={makePrimary ? colors.mountainPurple : colors.gray}
          />
          <Text style={styles.checkboxLabel}>Marcar como documento principal</Text>
        </TouchableOpacity>
        <Button title="Guardar documento" variant="secondary" onPress={handleSubmit} loading={create.isPending} />
      </View>
    </Sheet>
  );
}

function AddVehicleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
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
      Alert.alert("Datos incompletos", "La placa es obligatoria.");
      return;
    }
    const capacityInt = parseInt(capacity, 10);
    if (!capacityInt || capacityInt < 1) {
      Alert.alert("Capacidad inválida", "Indica una capacidad válida.");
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
          ? Object.values(err.response.data?.errors ?? {}).flat().join("\n") || "Datos inválidos."
          : err?.response?.data?.message ?? "Intenta de nuevo.";
      Alert.alert("No se pudo guardar", message);
    }
  };

  const typeLabel = VEHICLE_TYPES.find((t) => t.value === vehicleType)?.label ?? vehicleType;

  return (
    <Sheet visible={visible} onClose={onClose} title="Nuevo vehículo">
      <View style={styles.sheetBody}>
        <FormField label="Placa">
          <TextInput
            style={styles.input}
            value={plate}
            onChangeText={setPlate}
            autoCapitalize="characters"
            placeholder="ABC12D"
            placeholderTextColor={colors.gray}
            maxLength={16}
          />
        </FormField>
        <FormField label="Tipo">
          <TouchableOpacity
            onPress={() => setTypePickerOpen(true)}
            activeOpacity={0.7}
            style={[styles.input, styles.pickerRow]}
          >
            <Text style={styles.pickerText}>{typeLabel}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.gray} />
          </TouchableOpacity>
        </FormField>
        <FormField label="Capacidad (pasajeros)">
          <TextInput
            style={styles.input}
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="number-pad"
          />
        </FormField>
        <FormField label="Color">
          <TextInput style={styles.input} value={color} onChangeText={setColor} />
        </FormField>
        <FormField label="Marca">
          <TextInput style={styles.input} value={make} onChangeText={setMake} />
        </FormField>
        <FormField label="Modelo">
          <TextInput style={styles.input} value={model} onChangeText={setModel} />
        </FormField>
        <FormField label="Año">
          <TouchableOpacity
            onPress={() => setYearPickerOpen(true)}
            activeOpacity={0.7}
            style={[styles.input, styles.pickerRow]}
          >
            <Text style={[styles.pickerText, !year && styles.pickerPlaceholder]}>
              {year || "Selecciona el año"}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.gray} />
          </TouchableOpacity>
        </FormField>
        <Button title="Guardar vehículo" variant="secondary" onPress={handleSubmit} loading={create.isPending} />
      </View>

      <Sheet visible={typePickerOpen} onClose={() => setTypePickerOpen(false)} title="Tipo de vehículo">
        <View style={styles.sheetBody}>
          {VEHICLE_TYPES.map((t) => (
            <TouchableOpacity
              key={t.value}
              style={styles.option}
              onPress={() => {
                setVehicleType(t.value);
                setTypePickerOpen(false);
              }}
            >
              <Text style={styles.optionText}>{t.label}</Text>
              {vehicleType === t.value ? (
                <Ionicons name="checkmark" size={18} color={colors.mountainPurple} />
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </Sheet>

      <Sheet visible={yearPickerOpen} onClose={() => setYearPickerOpen(false)} title="Año del vehículo">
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
                  <Ionicons name="checkmark" size={18} color={colors.mountainPurple} />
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
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.row}>
      <Ionicons
        name={icon}
        size={18}
        color={destructive ? colors.adventureCoral : colors.rockGray}
        style={{ marginRight: spacing.md }}
      />
      <Text style={[styles.rowLabel, destructive && { color: colors.adventureCoral }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.gray} />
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

  React.useEffect(() => {
    if (visible) {
      setFirstName(user.first_name || "");
      setLastName(user.last_name || "");
      setUsername(user.username || "");
      setPhoneNumber(user.phone_number || "");
      setEmail(user.email || "");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setEditError("");
    }
  }, [visible, user]);

  const handleUpdate = async () => {
    setEditError("");
    setIsLoading(true);
    try {
      if (newPassword) {
        if (newPassword.length < 8) {
          setEditError("La contraseña debe tener al menos 8 caracteres.");
          return;
        }
        if (newPassword !== confirmPassword) {
          setEditError("Las contraseñas no coinciden.");
          return;
        }
        if (!currentPassword) {
          setEditError("La contraseña actual es requerida.");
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
        setEditError(err.response?.data?.message ?? "Ocurrió un error.");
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
            <Text style={styles.modalTitle}>Editar perfil</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={26} color={colors.rockGray} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {editError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{editError}</Text>
              </View>
            ) : null}
            <FormField label="Nombre">
              <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />
            </FormField>
            <FormField label="Apellido">
              <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />
            </FormField>
            <FormField label="Usuario">
              <TextInput style={styles.input} value={username} onChangeText={setUsername} autoCapitalize="none" />
            </FormField>
            <FormField label="Correo">
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label="Teléfono (E.164)">
              <TextInput
                style={styles.input}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                placeholder="+573000000000"
                placeholderTextColor={colors.gray}
              />
            </FormField>
            <Text style={styles.modalSection}>Cambiar contraseña (opcional)</Text>
            <FormField label="Contraseña actual">
              <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
            </FormField>
            <FormField label="Nueva contraseña">
              <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            </FormField>
            <FormField label="Confirmar contraseña">
              <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            </FormField>
            <Button title="Guardar cambios" variant="secondary" loading={isLoading} onPress={handleUpdate} />
            <Button title="Cancelar" variant="ghost" onPress={onClose} style={{ marginTop: spacing.sm }} />
            <View style={{ height: spacing["2xl"] }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mistWhite,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingBottom: 140,
  },
  loading: {
    paddingVertical: spacing.xl,
    alignItems: "center",
  },
  header: {
    backgroundColor: colors.mountainPurple,
    paddingTop: spacing["3xl"] + 12,
    paddingBottom: spacing["2xl"],
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  avatar: {
    marginBottom: spacing.md,
    borderWidth: 3,
    borderColor: colors.mistWhite,
  },
  userName: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: colors.white,
  },
  userUsername: {
    fontSize: typography.sizes.sm,
    color: "rgba(255,255,255,0.85)",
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
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  metaChipText: {
    color: colors.white,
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
    color: colors.gray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  addLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.mountainPurple,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lightGray,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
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
    color: colors.rockGray,
  },
  rowValue: {
    fontSize: typography.sizes.xs,
    color: colors.gray,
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
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lightGray,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: typography.sizes.sm,
    color: colors.gray,
    textAlign: "center",
  },
  deleteHint: {
    marginTop: spacing.md,
    fontSize: typography.sizes.xs,
    color: colors.gray,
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
    color: colors.gray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  checkboxLabel: {
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerText: {
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
  },
  pickerPlaceholder: {
    color: colors.gray,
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
    color: colors.rockGray,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.mistWhite,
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
    borderBottomColor: colors.lightGray,
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.rockGray,
  },
  modalBody: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  modalSection: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.mountainPurple,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  errorContainer: {
    backgroundColor: "rgba(255,107,107,0.1)",
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.adventureCoral,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
});
