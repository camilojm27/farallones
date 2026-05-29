import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import FieldRequirementsAdmin from '../../../../components/FieldRequirementsAdmin';

export default function CommunityFieldRequirementsScreen() {
    const { slug } = useLocalSearchParams<{ slug: string }>();

    return (
        <FieldRequirementsAdmin
            scope="community"
            slug={slug}
            title="Campos requeridos"
            subtitle="Define qué datos pides a las personas cuando se unen a tu comunidad. Si ya los tienen en su perfil, no se les vuelven a pedir."
        />
    );
}
