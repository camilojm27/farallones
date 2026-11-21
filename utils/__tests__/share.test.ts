import { Share } from 'react-native';
import { shareMessage } from '../share';

describe('shareMessage', () => {
    afterEach(() => jest.restoreAllMocks());

    it('shares the message and reports success', async () => {
        const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
        await expect(shareMessage('hola')).resolves.toBe(true);
        expect(spy).toHaveBeenCalledWith({ message: 'hola' });
    });

    it('treats a dismissed sheet as not shared', async () => {
        jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction, activityType: undefined });
        await expect(shareMessage('hola')).resolves.toBe(false);
    });

    it('swallows errors', async () => {
        jest.spyOn(Share, 'share').mockRejectedValue(new Error('boom'));
        await expect(shareMessage('hola')).resolves.toBe(false);
    });
});
