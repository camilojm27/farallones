import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Input, Sheet } from '../ui';
import { useCreateInvite } from '../../hooks/useCommunityAdmin';
import { roleLabel } from '../../utils/labels';
import { apiMessage } from './format';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { CommunityInvite, CommunityRoleKey, CreateInvitePayload } from '../../types';

const ROLES: CommunityRoleKey[] = ['member', 'moderator', 'admin'];
const EXPIRY_DAYS: (number | null)[] = [null, 1, 7, 30];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Every option of a new invite: role on joining, uses, expiry and, optionally, one person. */
export function CreateInviteSheet({
    visible,
    onClose,
    slug,
    onCreated,
}: {
    visible: boolean;
    onClose: () => void;
    slug: string;
    onCreated: (invite: CommunityInvite) => void;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);
    const create = useCreateInvite(slug);
    const [role, setRole] = useState<CommunityRoleKey>('member');
    const [maxUses, setMaxUses] = useState('');
    const [expiresDays, setExpiresDays] = useState<number | null>(null);
    const [email, setEmail] = useState('');
    const [usesError, setUsesError] = useState<string | undefined>();
    const [emailError, setEmailError] = useState<string | undefined>();
    const [formError, setFormError] = useState<string | undefined>();

    // Each opening starts from the defaults (state adjusted during render, not in an effect).
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setRole('member');
            setMaxUses('');
            setExpiresDays(null);
            setEmail('');
            setUsesError(undefined);
            setEmailError(undefined);
            setFormError(undefined);
        }
    }

    const expiryLabel = (days: number | null) =>
        days === null ? t('admin.noExpire') : t('admin.expireDays', { count: days });

    const handleCreate = async () => {
        const payload: CreateInvitePayload = { role_on_join: role };
        let valid = true;
        if (maxUses.trim()) {
            const n = Number(maxUses.trim());
            if (!Number.isInteger(n) || n < 1) {
                setUsesError(t('admin.invalidUsesMessage'));
                valid = false;
            } else {
                payload.max_uses = n;
            }
        }
        if (email.trim()) {
            if (!EMAIL.test(email.trim())) {
                setEmailError(t('admin.invalidEmail'));
                valid = false;
            } else {
                payload.invited_email = email.trim();
            }
        }
        if (!valid) return;
        if (expiresDays) {
            payload.expires_at = new Date(Date.now() + expiresDays * 86_400_000).toISOString();
        }
        setFormError(undefined);
        try {
            const invite = await create.mutateAsync(payload);
            onClose();
            onCreated(invite);
        } catch (error) {
            setFormError(apiMessage(error, t('admin.createError')));
        }
    };

    return (
        <Sheet visible={visible} onClose={onClose} title={t('admin.newInvite')}>
            <View style={styles.body}>
                <Text style={styles.label}>{t('admin.roleOnJoin')}</Text>
                <View style={styles.chips}>
                    {ROLES.map((r) => (
                        <Chip key={r} label={roleLabel(r)} selected={role === r} onPress={() => setRole(r)} />
                    ))}
                </View>

                <Input
                    label={t('admin.maxUsesLabel')}
                    hint={t('admin.maxUsesHint')}
                    value={maxUses}
                    onChangeText={(value) => {
                        setMaxUses(value);
                        setUsesError(undefined);
                    }}
                    keyboardType="number-pad"
                    placeholder={t('admin.unlimited')}
                    error={usesError}
                />

                <Text style={styles.label}>{t('admin.expiresIn')}</Text>
                <View style={styles.chips}>
                    {EXPIRY_DAYS.map((days) => (
                        <Chip
                            key={String(days)}
                            label={expiryLabel(days)}
                            selected={expiresDays === days}
                            onPress={() => setExpiresDays(days)}
                        />
                    ))}
                </View>

                <Input
                    label={t('admin.personalLabel')}
                    hint={t('admin.personalHint')}
                    value={email}
                    onChangeText={(value) => {
                        setEmail(value);
                        setEmailError(undefined);
                    }}
                    keyboardType="email-address"
                    autoComplete="off"
                    placeholder={t('admin.personalPlaceholder')}
                    error={emailError}
                />

                {formError ? (
                    <Text style={styles.error} accessibilityRole="alert">
                        {formError}
                    </Text>
                ) : null}

                <Button title={t('admin.createInvite')} variant="inverse" onPress={handleCreate} loading={create.isPending} />
            </View>
        </Sheet>
    );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    const styles = useThemedStyles(makeStyles);
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            hitSlop={4}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
        >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
        </Pressable>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        body: { paddingBottom: spacing.lg },
        label: { ...textStyles.labelSmall, color: c.textPrimary, marginBottom: spacing.sm },
        chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
        chip: {
            minHeight: 40,
            justifyContent: 'center',
            paddingHorizontal: spacing.lg,
            borderRadius: radii.pill,
            backgroundColor: c.surfaceMuted,
        },
        chipSelected: { backgroundColor: c.inverseSurface },
        chipText: { ...textStyles.labelSmall, color: c.textPrimary },
        chipTextSelected: { color: c.onInverseSurface },
        pressed: { opacity: 0.8 },
        error: { ...textStyles.paragraphSmall, color: c.dangerText, marginBottom: spacing.md },
    });
