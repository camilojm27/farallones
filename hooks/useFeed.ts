import { useQuery } from '@tanstack/react-query';
import { FeedService } from '../services/FeedService';

export const feedKeys = {
    all: ['feed'] as const,
};

export function useFeed() {
    return useQuery({
        queryKey: feedKeys.all,
        queryFn: () => FeedService.getFeed(),
    });
}
