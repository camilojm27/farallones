import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePublishEvent, useDeleteEvent, eventKeys } from '../useEvent';
import { useDeleteCommunity, communityKeys } from '../useCommunity';
import { EventService } from '../../services/EventService';
import { CommunityService } from '../../services/CommunityService';
import { feedKeys } from '../useFeed';

jest.mock('../../utils/axios', () => ({ __esModule: true, default: {} }));
jest.mock('../../utils/pushNotifications', () => ({ offerPushAfterRegistration: jest.fn() }));
jest.mock('../../services/EventService', () => ({ EventService: { publish: jest.fn(), remove: jest.fn() } }));
jest.mock('../../services/CommunityService', () => ({ CommunityService: { remove: jest.fn() } }));

function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
    for (const key of [feedKeys.all, eventKeys.discover(), communityKeys.events('andes'), communityKeys.list()]) {
        client.setQueryData(key, []);
    }
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

it('publishing refreshes discovery, feed and community events', async () => {
    const { client, wrapper } = setup();
    const event = { slug: 'walk', status: 'published' };
    (EventService.publish as jest.Mock).mockResolvedValue(event);
    const { result } = await renderHook(() => usePublishEvent('andes'), { wrapper });
    await act(async () => { await result.current.mutateAsync('walk'); });
    expect(client.getQueryData(eventKeys.detail('walk'))).toEqual(event);
    for (const key of [feedKeys.all, eventKeys.discover(), communityKeys.events('andes')]) {
        expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }
    client.clear();
});

it('deleting an event removes its cached detail and refreshes discovery', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(eventKeys.detail('walk'), { slug: 'walk' });
    (EventService.remove as jest.Mock).mockResolvedValue(undefined);
    const { result } = await renderHook(() => useDeleteEvent('walk', 'andes'), { wrapper });
    await act(async () => { await result.current.mutateAsync(); });
    expect(client.getQueryData(eventKeys.detail('walk'))).toBeUndefined();
    expect(client.getQueryState(eventKeys.discover())?.isInvalidated).toBe(true);
    client.clear();
});

it('a failed community deletion keeps the existing cached detail', async () => {
    const { client, wrapper } = setup();
    const community = { slug: 'andes' };
    client.setQueryData(communityKeys.detail('andes'), community);
    (CommunityService.remove as jest.Mock).mockRejectedValue(new Error('Forbidden'));
    const { result } = await renderHook(() => useDeleteCommunity('andes'), { wrapper });
    await act(async () => { await expect(result.current.mutateAsync()).rejects.toThrow('Forbidden'); });
    expect(client.getQueryData(communityKeys.detail('andes'))).toEqual(community);
    client.clear();
});
