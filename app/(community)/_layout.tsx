import { Stack } from 'expo-router';
import React from 'react';

export default function CommunityLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="create" />
            <Stack.Screen name="[slug]/index" />
            <Stack.Screen name="[slug]/join" />
            <Stack.Screen name="[slug]/edit" />
            <Stack.Screen name="[slug]/members" />
            <Stack.Screen name="[slug]/events/new" />
            <Stack.Screen name="[slug]/admin" />
            <Stack.Screen name="[slug]/admin/field-requirements" />
            <Stack.Screen name="[slug]/events/[eventSlug]/field-requirements" />
        </Stack>
    );
}
