import React, { useContext } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { AuthContext } from '../../context/AuthContext';
import { loginWithReturnTo } from '../../utils/deepLinks';

/**
 * Shared community link (`/c/{slug}`, FARA-24). Community screens need a
 * session, so a signed-out user goes through login and comes back here.
 */
export default function CommunityLinkScreen() {
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const { user } = useContext(AuthContext);

    if (!user) {
        return <Redirect href={loginWithReturnTo(`/c/${slug}`) as any} />;
    }

    return <Redirect href={`/(communities)/community/${slug}` as any} />;
}
