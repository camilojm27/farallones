import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import TrailModeScreen from '../../app/(tabs)/(home,events,communities,profile)/event/[slug]/trail';
import type { TrailPack } from '../../types';

/**
 * FARA-73 — "Hecho cuando": on a phone without the local model (the TECNO)
 * no AI control appears, and the manual list with its search still works.
 */

let mockAvailability: string | undefined = 'unavailable';
const mockMark = jest.fn(async () => {});
const mockPack: TrailPack = {
    event: { id: 5, slug: 'pico', title: 'Amanecer en Pico de Loro', starts_at: '2026-11-25T10:30:00Z', ends_at: '2026-11-25T19:00:00Z', timezone: 'America/Bogota' },
    generated_at: '2026-11-22T06:41:00Z',
    delete_after: '2026-11-26T19:00:00Z',
    attendees: [
        ['Mateo', 'Ardila', false],
        ['Laura', 'Caicedo', null],
        ['Ana', 'Quintero', true],
    ].map(([first, last, attended], i) => ({
        attendee_id: i + 1,
        user_id: i + 1,
        first_name: first as string,
        last_name: last as string,
        phone_number: '3105550100',
        country_code: 'CO',
        blood_type: 'O+',
        allergies: [],
        health_coverage: null,
        emergency_contact: null,
        attended: attended as boolean | null,
        attendance_marked_at: null,
    })),
};

jest.mock('../../i18n', () => ({ __esModule: true, default: { t: (key: string) => key, language: 'es' } }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ slug: 'pico' }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'es' } }) }));
jest.mock('../../hooks/useEvent', () => ({
    useEvent: () => ({ data: { title: 'Amanecer en Pico de Loro', viewer: { can_see_attendee_details: true } }, isLoading: false, isError: false }),
}));
jest.mock('../../hooks/useTrail', () => ({
    useAiAvailability: () => ({ data: mockAvailability, refetch: jest.fn() }),
    useTrailMode: () => ({
        pack: mockPack,
        sync: 'pending',
        attended: (id: number) => mockPack.attendees.find((a) => a.attendee_id === id)!.attended,
        download: { mutate: jest.fn(), isPending: false },
        mark: mockMark,
        remove: jest.fn(),
    }),
}));
jest.mock('../../hooks/useTheme', () => ({ useTheme: () => ({ tokens: {} }) }));
jest.mock('../../hooks/useThemedStyles', () => ({ useThemedStyles: () => ({}) }));
jest.mock('../event', () => ({ makeFactStyles: () => ({}) }));
jest.mock('../LoadErrorState', () => ({ LoadErrorState: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));
jest.mock('../ui', () => {
    const { Pressable, Text, TextInput, View } = jest.requireActual('react-native');
    const Button = ({ title, onPress, disabled }: any) => <Pressable onPress={onPress} disabled={disabled}><Text>{title}</Text></Pressable>;
    return {
        Button,
        IconButton: ({ accessibilityLabel, onPress }: any) => <Pressable accessibilityLabel={accessibilityLabel} onPress={onPress} />,
        Input: ({ label, placeholder, ...props }: any) => <TextInput accessibilityLabel={label ?? placeholder} {...props} />,
        Notice: ({ title, message }: any) => <Text>{[title, message].filter(Boolean).join(' ')}</Text>,
        SectionHeader: ({ title }: any) => <Text>{title}</Text>,
        EmptyState: ({ title }: any) => <Text>{title}</Text>,
        Card: ({ children }: any) => <View>{children}</View>,
        ScreenHeader: () => null,
        Sheet: () => null,
        ConfirmSheet: () => null,
        SkeletonRows: () => null,
        Avatar: () => null,
        useToast: () => ({ show: jest.fn() }),
    };
});

beforeEach(() => jest.clearAllMocks());

it('without a local model shows no AI control and says it runs in standard mode', async () => {
    mockAvailability = 'unavailable';
    const screen = await render(<TrailModeScreen />);
    expect(screen.queryByText('trail.rollCall.read')).toBeNull();
    expect(screen.queryByText('trail.safety.ask')).toBeNull();
    expect(screen.queryByText('trail.prep.modelDownload')).toBeNull();
    expect(screen.getByText(/trail.prep.standardTitle/)).toBeTruthy();
    // The manual list and its search are there.
    expect(screen.getByText('Mateo Ardila')).toBeTruthy();
    expect(screen.getByText('trail.status.missing')).toBeTruthy();
});

it('the manual search and marking work without a model', async () => {
    mockAvailability = 'unavailable';
    const screen = await render(<TrailModeScreen />);
    await fireEvent.changeText(screen.getByLabelText('trail.list.search'), 'laura');
    expect(screen.queryByText('Mateo Ardila')).toBeNull();
    await fireEvent.press(screen.getByLabelText('trail.row.markHere'));
    expect(mockMark).toHaveBeenCalledWith({ 2: true });
});

it('with the local model ready shows the roll call and the safety question', async () => {
    mockAvailability = 'available';
    const screen = await render(<TrailModeScreen />);
    expect(screen.getByText('trail.rollCall.read')).toBeTruthy();
    expect(screen.getByText('trail.safety.ask')).toBeTruthy();
});

it('while it is still checking the model shows no AI control', async () => {
    mockAvailability = undefined;
    const screen = await render(<TrailModeScreen />);
    expect(screen.queryByText('trail.rollCall.read')).toBeNull();
});
