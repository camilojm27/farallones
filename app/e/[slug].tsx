import React, { useContext } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { AuthContext } from '../../context/AuthContext';
import { loginWithReturnTo } from '../../utils/deepLinks';

/**
 * Shared event link (`/e/{slug}`, FARA-24). Event screens need a session, so
 * a signed-out user goes through login and comes back here.
 */
export default function EventLinkScreen() {
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const { user } = useContext(AuthContext);

    if (!user) {
        return <Redirect href={loginWithReturnTo(`/e/${slug}`) as any} />;
    }

    return <Redirect href={`/(events)/event/${slug}` as any} />;
}
