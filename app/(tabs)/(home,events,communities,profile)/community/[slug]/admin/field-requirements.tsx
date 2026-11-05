import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import FieldRequirementsAdmin from '../../../../../../components/FieldRequirementsAdmin';

export default function CommunityFieldRequirementsScreen() {
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();

    return (
        <FieldRequirementsAdmin
            scope="community"
            slug={slug}
            title={t('fieldReq.communityTitle')}
            subtitle={t('fieldReq.communitySubtitle')}
        />
    );
}
