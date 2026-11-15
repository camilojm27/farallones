import { useContext, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { AuthContext } from "../../../context/AuthContext";
import { loadUser } from "../../../services/AuthService";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { ProfileHeader } from "../../../components/profile/ProfileHeader";
import { MissingDataBlock } from "../../../components/profile/MissingDataBlock";
import { ProfileGroup, ProfileGroupSkeleton, ProfileRow } from "../../../components/profile/ProfileGroup";
import { FieldEditSheet } from "../../../components/profile/FieldEditSheet";
import { AddDocumentSheet, DocumentSheet } from "../../../components/profile/DocumentSheets";
import { AddVehicleSheet, VehicleSheet } from "../../../components/profile/VehicleSheets";
import { AccountSheet } from "../../../components/profile/AccountSheet";
import { useIdentityDocuments, useProfileData, useVehicles } from "../../../hooks/useProfile";
import { useTheme } from "../../../hooks/useTheme";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import { countryName, fieldLabel } from "../../../utils/labels";
import {
  DOCUMENT_STEP,
  documentDetail,
  documentTitle,
  formatProfileValue,
  groupProfileFields,
  missingProfileData,
  vehicleDetail,
} from "../../../utils/profile";
import { findCountry } from "../../../constants/countries";
import { textStyles } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import type { IdentityDocument, ProfileFieldDefinition, UserVehicle } from "../../../types";
import type { ThemeTokens } from "../../../theme";

/** The completion flow: the missing data it walks through and where it is. */
type Flow = { steps: string[]; index: number };

/**
 * Perfil: where a person keeps, once, the data communities and outings ask
 * for, so joining or registering is one tap. The Noche header says who sees
 * it; then what is still missing (the one strong block), then the data grouped
 * by purpose. Every edit happens in a sheet.
 */
export default function Profile() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const profileQuery = useProfileData();
  const documentsQuery = useIdentityDocuments();
  const vehiclesQuery = useVehicles();

  const [editing, setEditing] = useState<ProfileFieldDefinition | null>(null);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [addDocumentOpen, setAddDocumentOpen] = useState(false);
  const [openDocument, setOpenDocument] = useState<IdentityDocument | null>(null);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [openVehicle, setOpenVehicle] = useState<UserVehicle | null>(null);
  const [accountKey, setAccountKey] = useState<number | null>(null);

  const definitions = useMemo(() => profileQuery.data?.definitions ?? [], [profileQuery.data]);
  const values = useMemo(() => profileQuery.data?.data ?? {}, [profileQuery.data]);
  const documents = documentsQuery.data ?? [];
  const vehicles = vehiclesQuery.data ?? [];
  const groups = useMemo(() => groupProfileFields(definitions), [definitions]);
  const missing = useMemo(
    () => missingProfileData(definitions, values, documentsQuery.data ? documents.length : 1),
    // `documents` is derived from the query data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [definitions, values, documentsQuery.data],
  );

  const isLoading = profileQuery.isLoading || documentsQuery.isLoading || vehiclesQuery.isLoading;
  const loadFailed = profileQuery.isError && !profileQuery.data;
  const refreshing = profileQuery.isRefetching || documentsQuery.isRefetching || vehiclesQuery.isRefetching;

  const refresh = () => {
    void profileQuery.refetch();
    void documentsQuery.refetch();
    void vehiclesQuery.refetch();
  };

  // The step of the completion flow on screen, if any.
  const flowStep = flow ? flow.steps[flow.index] : null;
  const flowDefinition = flowStep && flowStep !== DOCUMENT_STEP
    ? definitions.find((def) => def.field_key === flowStep) ?? null
    : null;
  const advanceFlow = () =>
    setFlow((current) =>
      current && current.index + 1 < current.steps.length ? { ...current, index: current.index + 1 } : null,
    );
  const sheetDefinition = flowDefinition ?? editing;

  const openAccount = () => setAccountKey((key) => (key ?? 0) + 1);

  if (!user) {
    return (
      <View style={styles.container}>
        <ProfileGroupSkeleton />
      </View>
    );
  }

  const fieldRows = (defs: ProfileFieldDefinition[]) =>
    defs.map((def) => (
      <ProfileRow
        key={def.field_key}
        label={fieldLabel(def.i18n_label_key, def.field_key)}
        value={formatProfileValue(def, values[def.field_key])}
        onPress={() => setEditing(def)}
      />
    ));

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: tabBarClearance }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.onNightMuted} />}
      >
        <ProfileHeader user={user} onSettings={() => router.push("/settings")} />

        {!isLoading && !loadFailed && missing.steps.length > 0 && (
          <View style={styles.missing}>
            <MissingDataBlock
              count={missing.steps.length}
              onComplete={() => {
                setEditing(null);
                setFlow({ steps: missing.steps, index: 0 });
              }}
            />
          </View>
        )}

        <ProfileGroup
          title={t("profile.groups.contact")}
          privacy={t("profile.privacy.contact")}
          actionLabel={t("common.edit")}
          onAction={openAccount}
        >
          <ProfileRow label={t("profile.email")} value={user.email || null} onPress={openAccount} />
          <ProfileRow label={t("profile.phone")} value={user.phone_number || null} onPress={openAccount} />
          <ProfileRow
            label={t("profile.country")}
            value={user.country_code ? countryName(user.country_code, findCountry(user.country_code)?.name) : null}
            onPress={openAccount}
          />
        </ProfileGroup>

        {isLoading ? (
          <>
            <ProfileGroupSkeleton />
            <ProfileGroupSkeleton />
          </>
        ) : loadFailed ? (
          <LoadErrorState onRetry={refresh} />
        ) : (
          <>
            {definitions.length === 0 ? (
              <ProfileGroup title={t("profile.groups.personal")} privacy={t("profile.noCatalog")} />
            ) : (
              <>
                {groups.personal.length > 0 && (
                  <ProfileGroup title={t("profile.groups.personal")} privacy={t("profile.privacy.personal")}>
                    {fieldRows(groups.personal)}
                  </ProfileGroup>
                )}
                {groups.safety.length > 0 && (
                  <ProfileGroup title={t("profile.groups.safety")} privacy={t("profile.privacy.safety")}>
                    {fieldRows(groups.safety)}
                  </ProfileGroup>
                )}
              </>
            )}

            <ProfileGroup
              title={t("profile.groups.documents")}
              privacy={t("profile.privacy.documents")}
              actionLabel={t("profile.add")}
              onAction={() => setAddDocumentOpen(true)}
            >
              {documentsQuery.isError && !documentsQuery.data ? (
                <LoadErrorState onRetry={() => void documentsQuery.refetch()} />
              ) : documents.length === 0 ? (
                <ProfileRow
                  label={t("profile.identityDoc")}
                  value={null}
                  onPress={() => setAddDocumentOpen(true)}
                />
              ) : (
                documents.map((doc) => (
                  <ProfileRow
                    key={doc.id}
                    label={documentTitle(doc)}
                    value={documentDetail(doc)}
                    onPress={() => setOpenDocument(doc)}
                  />
                ))
              )}
            </ProfileGroup>

            <ProfileGroup
              title={t("profile.groups.vehicles")}
              privacy={vehicles.length === 0 ? t("profile.noVehicles") : t("profile.privacy.vehicles")}
              actionLabel={t("profile.add")}
              onAction={() => setAddVehicleOpen(true)}
            >
              {vehiclesQuery.isError && !vehiclesQuery.data ? (
                <LoadErrorState onRetry={() => void vehiclesQuery.refetch()} />
              ) : (
                vehicles.map((vehicle) => (
                  <ProfileRow
                    key={vehicle.id}
                    label={vehicle.plate}
                    value={vehicleDetail(vehicle)}
                    onPress={() => setOpenVehicle(vehicle)}
                  />
                ))
              )}
            </ProfileGroup>
          </>
        )}

        <Text style={styles.footnote}>{t("profile.footnote")}</Text>
      </ScrollView>

      {sheetDefinition && (
        <FieldEditSheet
          key={`${sheetDefinition.field_key}-${flow?.index ?? "single"}`}
          definition={sheetDefinition}
          currentValue={values[sheetDefinition.field_key]}
          step={flow && flowDefinition ? { index: flow.index, total: flow.steps.length } : undefined}
          onClose={() => {
            setEditing(null);
            setFlow(null);
          }}
          onDone={() => (flowDefinition ? advanceFlow() : setEditing(null))}
        />
      )}

      <AddDocumentSheet
        visible={addDocumentOpen || flowStep === DOCUMENT_STEP}
        onClose={() => {
          setAddDocumentOpen(false);
          if (flowStep === DOCUMENT_STEP) setFlow(null);
        }}
        defaultCountry={user.country_code ?? "CO"}
        isFirst={documents.length === 0}
      />
      <DocumentSheet
        key={`document-${openDocument?.id ?? "none"}`}
        document={openDocument}
        onClose={() => setOpenDocument(null)}
      />
      <AddVehicleSheet visible={addVehicleOpen} onClose={() => setAddVehicleOpen(false)} />
      <VehicleSheet key={`vehicle-${openVehicle?.id ?? "none"}`} vehicle={openVehicle} onClose={() => setOpenVehicle(null)} />

      {accountKey !== null && (
        <AccountSheet
          key={accountKey}
          visible
          onClose={() => setAccountKey(null)}
          onSaved={async () => setUser(await loadUser())}
          user={user}
        />
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    missing: {
      paddingHorizontal: spacing.screen,
      marginTop: spacing.xl,
    },
    footnote: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      paddingHorizontal: spacing.screen,
      marginTop: spacing.xl,
    },
  });
