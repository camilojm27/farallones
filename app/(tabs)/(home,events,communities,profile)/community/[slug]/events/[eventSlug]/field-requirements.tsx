import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import FieldRequirementsAdmin from '../../../../../../../components/FieldRequirementsAdmin';

export default function EventFieldRequirementsScreen() {
    const { t } = useTranslation();
    const { eventSlug } = useLocalSearchParams<{ slug: string; eventSlug: string }>();

    return (
        <FieldRequirementsAdmin
            scope="event"
            slug={eventSlug}
            title={t('fieldReq.eventTitle')}
            subtitle={t('fieldReq.eventSubtitle')}
        />
    );
}
