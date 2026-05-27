import axios from '../utils/axios';
import type { FeedResponse } from '../types';

interface SingleResource<T> {
    data: T;
}

export const FeedService = {
    getFeed: async (): Promise<FeedResponse> => {
        const response = await axios.get<SingleResource<FeedResponse>>('/me/feed');
        return response.data.data;
    },
};
