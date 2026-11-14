import { Share } from 'react-native';

/**
 * Opens the system share sheet with a text message. Dismissing the sheet is
 * not an error; real failures are swallowed too, since there is nothing the
 * user could do about them.
 */
export async function shareMessage(message: string): Promise<boolean> {
    try {
        const result = await Share.share({ message });
        return result.action === Share.sharedAction;
    } catch {
        return false;
    }
}
