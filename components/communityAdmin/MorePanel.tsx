import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ListItem, useToast } from '../ui';
import { useDeleteCommunity } from '../../hooks/useCommunity';
import { apiMessage } from './format';
import type { Community } from '../../types';

/** The rest of the management screens, with the destructive action last. */
export function MorePanel({
    slug,
    viewer,
    memberCount,
    pendingVerifications,
}: {
    slug: string;
    viewer: Community['viewer'];
    memberCount: number | undefined;
    /** Undefined while unknown (still loading, or the viewer cannot verify). */
    pendingVerifications: number | undefined;
}) {
    const router = useRouter();
    const { t } = useTranslation();
    const toast = useToast();
    const remove = useDeleteCommunity(slug);

    // Deleting a community is destructive and cannot be undone: system alert.
    const handleDelete = () =>
        Alert.alert(t('community.deleteTitle'), t('community.deleteMessage'), [
            { text: t('common.cancel'), style: 'cancel' },
            {
                text: t('community.deleteConfirm'),
                style: 'destructive',
                onPress: () =>
                    remove.mutate(undefined, {
                        onSuccess: () => router.dismissTo('/(communities)/communities'),
                        onError: (error) => toast.show(apiMessage(error, t('community.deleteError'))),
                    }),
            },
        ]);

    return (
        <View>
            <ListItem
                leading="people-outline"
                title={t('admin.members')}
                description={memberCount !== undefined ? t('admin.membersDescription', { count: memberCount }) : undefined}
                onPress={() => router.push(`/community/${slug}/members` as any)}
                divider
            />
            {viewer?.can_verify_members ? (
                <ListItem
                    leading="shield-checkmark-outline"
                    title={t('admin.verifications')}
                    description={
                        pendingVerifications === undefined
                            ? undefined
                            : pendingVerifications > 0
                              ? t('admin.verificationsPending', { count: pendingVerifications })
                              : t('admin.verificationsNone')
                    }
                    onPress={() => router.push(`/community/${slug}/admin/verifications` as any)}
                    divider
                />
            ) : null}
            {viewer?.can_manage_field_requirements ? (
                <ListItem
                    leading="options-outline"
                    title={t('admin.requiredFields')}
                    description={t('admin.requiredFieldsDescription')}
                    onPress={() => router.push(`/community/${slug}/admin/field-requirements` as any)}
                    divider
                />
            ) : null}
            {viewer?.can_edit ? (
                <ListItem
                    leading="create-outline"
                    title={t('admin.editCommunity')}
                    description={t('admin.editCommunityDescription')}
                    onPress={() => router.push(`/community/${slug}/edit`)}
                    divider
                />
            ) : null}
            {viewer?.can_create_events ? (
                <ListItem
                    leading="calendar-outline"
                    title={t('admin.createEvent')}
                    description={t('admin.createEventDescription')}
                    onPress={() => router.push(`/community/${slug}/events/new`)}
                    divider
                />
            ) : null}
            {viewer?.can_delete ? (
                <ListItem
                    leading="trash-outline"
                    title={t('community.deleteConfirm')}
                    description={t('admin.deleteDescription')}
                    destructive
                    disabled={remove.isPending}
                    onPress={handleDelete}
                    trailing={<View />}
                />
            ) : null}
        </View>
    );
}
