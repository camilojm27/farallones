import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import FieldRequirementsAdmin from '../../../../../components/FieldRequirementsAdmin';

export default function EventFieldRequirementsScreen() {
    const { eventSlug } = useLocalSearchParams<{ slug: string; eventSlug: string }>();

    return (
        <FieldRequirementsAdmin
            scope="event"
            slug={eventSlug}
            title="Campos del evento"
            subtitle="Datos adicionales que pides solo para este evento (además de los de la comunidad). Si la persona ya los tiene, no se le vuelven a pedir."
        />
    );
}
