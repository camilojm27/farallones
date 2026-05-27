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
} from "react-native";
import React, { useContext, useState } from "react";
import { AuthContext } from "../../context/AuthContext";
import { logout, loadUser, updateUser } from "../../services/AuthService";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../constants/Colors";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";
import { Button, Avatar } from "../../components/ui";

const Settings = () => {
  const { user, setUser } = useContext(AuthContext);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // Form state
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [username, setUsername] = useState(user?.username || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [email, setEmail] = useState(user?.email || "");

  const handleLogout = async () => {
    Alert.alert("Cerrar Sesión", "¿Estás seguro que deseas cerrar sesión?", [
      {
        text: "Cancelar",
        style: "cancel",
      },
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

  const openEditModal = () => {
    setFirstName(user?.first_name || "");
    setLastName(user?.last_name || "");
    setUsername(user?.username || "");
    setPhoneNumber(user?.phone_number || "");
    setEmail(user?.email || "");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setEditError("");
    setIsEditModalVisible(true);
  };

  const handleUpdateProfile = async () => {
    setEditError("");
    setIsLoading(true);

    try {
      // Validate passwords if provided
      if (newPassword) {
        if (newPassword.length < 8) {
          setEditError("La contraseña debe tener al menos 8 caracteres.");
          setIsLoading(false);
          return;
        }
        if (newPassword !== confirmPassword) {
          setEditError("Las contraseñas no coinciden.");
          setIsLoading(false);
          return;
        }
        if (!currentPassword) {
          setEditError("La contraseña actual es requerida para cambiar la contraseña.");
          setIsLoading(false);
          return;
        }
      }

      const updateData: any = {
        first_name: firstName,
        last_name: lastName,
        username: username || null,
        email: email,
        phone_number: phoneNumber || null,
      };

      if (newPassword && currentPassword) {
        updateData.current_password = currentPassword;
        updateData.password = newPassword;
        updateData.password_confirmation = confirmPassword;
      }

      // Use the updateUser service
      await updateUser(updateData);
      
      // Reload user data
      const updatedUser = await loadUser();
      setUser(updatedUser);
      
      setIsEditModalVisible(false);
      Alert.alert("Éxito", "¡Perfil actualizado exitosamente!");
    } catch (error: any) {
      if (error.response?.status === 422) {
        const errors = error.response.data.errors || error.response.data.message;
        if (typeof errors === 'object') {
            const errorMessages = Object.values(errors).flat().join("\n");
            setEditError(errorMessages as string);
        } else {
            setEditError(errors as string);
        }
      } else if (error.response?.data?.message) {
        setEditError(error.response.data.message);
      } else {
        setEditError("Ocurrió un error inesperado. Inténtalo de nuevo.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Avatar name={`${user.first_name} ${user.last_name}`} size={100} style={styles.avatarContainer} />
        <Text style={styles.userName}>
          {user.first_name} {user.last_name}
        </Text>
        {user.username && (
          <Text style={styles.userUsername}>@{user.username}</Text>
        )}
        <Button
          title="Editar Perfil"
          onPress={openEditModal}
          variant="secondary"
          style={styles.editButton}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información Personal</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Correo electrónico</Text>
            <Text style={styles.infoValue}>{user.email}</Text>
          </View>

          {user.email_verified_at && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
              <Text style={styles.verifiedText}>Correo verificado</Text>
            </View>
          )}

          {user.phone_number && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Teléfono</Text>
              <Text style={styles.infoValue}>{user.phone_number}</Text>
            </View>
          )}

          {user.username && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Usuario</Text>
              <Text style={styles.infoValue}>@{user.username}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>ID de Usuario</Text>
            <Text style={styles.infoValue}>#{user.id}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Detalles de Cuenta</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Miembro desde</Text>
            <Text style={styles.infoValue}>{formatDate(user.created_at)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Última actualización</Text>
            <Text style={styles.infoValue}>{formatDate(user.updated_at)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Button
          title="Cerrar Sesión"
          onPress={handleLogout}
          variant="primary"
        />
      </View>

      {/* Edit Profile Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Perfil</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
                <Ionicons name="close" size={28} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {editError ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{editError}</Text>
                </View>
              ) : null}

              <Text style={styles.sectionLabel}>Información Personal</Text>

              <Text style={styles.inputLabel}>Nombre</Text>
              <TextInput
                style={styles.input}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Ingresa tu nombre"
                placeholderTextColor={COLORS.gray}
              />

              <Text style={styles.inputLabel}>Apellido</Text>
              <TextInput
                style={styles.input}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Ingresa tu apellido"
                placeholderTextColor={COLORS.gray}
              />

              <Text style={styles.inputLabel}>Usuario</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Ingresa tu usuario"
                placeholderTextColor={COLORS.gray}
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Correo electrónico</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Ingresa tu correo"
                placeholderTextColor={COLORS.gray}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Teléfono</Text>
              <TextInput
                style={styles.input}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="Ingresa tu teléfono"
                placeholderTextColor={COLORS.gray}
                keyboardType="phone-pad"
              />

              <Text style={[styles.sectionLabel, styles.passwordSectionLabel]}>
                Cambiar Contraseña (Opcional)
              </Text>

              <Text style={styles.inputLabel}>Contraseña Actual</Text>
              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Ingresa tu contraseña actual"
                placeholderTextColor={COLORS.gray}
                secureTextEntry
              />

              <Text style={styles.inputLabel}>Nueva Contraseña</Text>
              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Ingresa tu nueva contraseña"
                placeholderTextColor={COLORS.gray}
                secureTextEntry
              />

              <Text style={styles.inputLabel}>Confirmar Nueva Contraseña</Text>
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirma tu nueva contraseña"
                placeholderTextColor={COLORS.gray}
                secureTextEntry
              />

              <Button
                title="Guardar Cambios"
                onPress={handleUpdateProfile}
                variant="secondary"
                loading={isLoading}
                style={{ marginTop: spacing["2xl"] }}
              />

              <Button
                title="Cancelar"
                onPress={() => setIsEditModalVisible(false)}
                variant="ghost"
                style={{ marginTop: spacing.md }}
              />
              <View style={styles.bottomPadding} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: spacing["3xl"] + 12,
    paddingBottom: spacing["2xl"] - 2,
    alignItems: "center",
    borderBottomLeftRadius: spacing["2xl"] - 2,
    borderBottomRightRadius: spacing["2xl"] - 2,
  },
  avatarContainer: {
    marginBottom: spacing.lg,
    borderWidth: 4,
    borderColor: COLORS.background,
  },
  userName: {
    fontSize: typography.sizes["3xl"],
    fontWeight: typography.weights.bold,
    color: COLORS.white,
    marginBottom: spacing.xs,
  },
  userUsername: {
    fontSize: typography.sizes.base,
    color: "rgba(255, 255, 255, 0.8)",
    fontWeight: typography.weights.medium,
    marginBottom: spacing.sm,
  },
  editButton: {
    marginTop: spacing.sm,
  },
  section: {
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: COLORS.text,
    marginBottom: spacing.lg,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: spacing.xl,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  infoRow: {
    marginBottom: spacing.lg,
  },
  infoLabel: {
    fontSize: typography.sizes.xs,
    color: COLORS.gray,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: typography.sizes.base,
    color: COLORS.text,
    fontWeight: typography.weights.medium,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(90, 140, 111, 0.1)",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginBottom: spacing.xl,
    gap: spacing.xs,
  },
  verifiedText: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: typography.weights.semibold,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(61, 61, 92, 0.6)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: spacing["2xl"],
    borderTopRightRadius: spacing["2xl"],
    maxHeight: "90%",
    paddingTop: spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  modalTitle: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: COLORS.text,
  },
  modalBody: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  sectionLabel: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: COLORS.primary,
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  passwordSectionLabel: {
    marginTop: spacing["2xl"],
  },
  inputLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: COLORS.text,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    fontSize: typography.sizes.base,
    color: COLORS.text,
  },
  errorContainer: {
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.3)",
  },
  errorText: {
    color: COLORS.accent,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    textAlign: "center",
  },
  bottomPadding: {
    height: spacing["3xl"],
  },
});

export default Settings;