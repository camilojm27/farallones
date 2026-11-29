import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import Login from '../../app/login';

const mockLogin = jest.fn();

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), push: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string | string[]) => (Array.isArray(key) ? key[0] : key) }) }));
jest.mock('../../services/AuthService', () => ({ login: (...args: unknown[]) => mockLogin(...args), loadUser: jest.fn() }));
jest.mock('../../hooks/useThemedStyles', () => ({ useThemedStyles: () => ({}) }));
jest.mock('../auth/AuthNight', () => ({ AuthNight: ({ children }: any) => children }));
jest.mock('../AuthHeader', () => ({ AuthHeader: () => null }));
jest.mock('../FormTextField', () => {
    const { forwardRef } = jest.requireActual('react');
    return { __esModule: true, default: forwardRef(({ label, ...props }: any, ref: any) => {
        const { TextInput } = jest.requireActual('react-native');
        return <TextInput ref={ref} accessibilityLabel={label} {...props} />;
    }) };
});
jest.mock('../ui', () => ({
    Notice: ({ message }: any) => {
        const { Text } = jest.requireActual('react-native');
        return <Text>{message}</Text>;
    },
    Button: ({ title, onPress }: any) => {
        const { Pressable, Text } = jest.requireActual('react-native');
        return <Pressable onPress={onPress}><Text>{title}</Text></Pressable>;
    },
}));

async function submit(status: number) {
    mockLogin.mockRejectedValueOnce({ response: { status } });
    const screen = await render(<Login />);
    await fireEvent.changeText(screen.getByLabelText('auth.fields.email'), 'judges@example.com');
    await fireEvent.changeText(screen.getByLabelText('auth.fields.password'), 'wrong-password');
    await fireEvent.press(screen.getByText('auth.login.submit'));
    return screen;
}

beforeEach(() => jest.clearAllMocks());

it('says to wait when the API rate limits the sign-in (FARA-29)', async () => {
    const screen = await submit(429);
    await waitFor(() => expect(screen.getByText('errors.tooManyAttempts')).toBeTruthy());
    expect(screen.queryByText('errors.unexpected')).toBeNull();
});

it('still says to check the credentials on a wrong password', async () => {
    const screen = await submit(422);
    await waitFor(() => expect(screen.getByText('auth.login.credentials')).toBeTruthy());
});
