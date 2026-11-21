import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EventFormScreen from '../../app/(tabs)/(home,events,communities,profile)/community/[slug]/events/new';

const mockSave = jest.fn();
const mockPublish = jest.fn();
const mockSign = jest.fn();
const mockUpload = jest.fn();
const mockReplace = jest.fn();
let mockEditSlug: string | undefined;
let mockPastEvents: unknown[] = [];
const mockEvent = {
    slug: 'walk', title: 'Hike', status: 'draft', mode: 'in_person', timezone: 'America/Bogota',
    starts_at: '2027-12-10T13:15:00Z', ends_at: '2027-12-10T18:00:00Z',
    viewer: { can_edit: true, can_publish: true },
};

jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ slug: 'andes', event: mockEditSlug }), useRouter: () => ({ replace: mockReplace, back: jest.fn() }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../i18n', () => ({ __esModule: true, default: { language: 'es', t: () => Array.from({ length: 12 }, (_, i) => `month-${i + 1}`) } }));
jest.mock('../../hooks/useCommunity', () => ({
    useCommunity: () => ({ data: { viewer: { can_create_events: true } } }),
    useCommunityEvents: () => ({ data: mockPastEvents }),
}));
jest.mock('../brand', () => ({ DateBlock: () => null }));
jest.mock('../../hooks/useEvent', () => ({
    useEvent: () => ({ data: mockEditSlug ? mockEvent : undefined }),
    useSaveEvent: () => ({ mutateAsync: mockSave }),
    usePublishEvent: () => ({ mutateAsync: mockPublish }),
}));
jest.mock('../../services/MediaService', () => ({ MediaService: { sign: (...args: unknown[]) => mockSign(...args), upload: (...args: unknown[]) => mockUpload(...args) } }));
jest.mock('../../hooks/useTheme', () => ({ useTheme: () => ({ tokens: {} }) }));
jest.mock('../../hooks/useThemedStyles', () => ({ useThemedStyles: () => ({}) }));
jest.mock('../ui/Icon', () => ({ Icon: () => null }));
jest.mock('../ImagePickerField', () => ({ ImagePickerField: ({ onPreparedChange, onChange }: any) => {
    const { Pressable, Text } = jest.requireActual('react-native');
    return <Pressable onPress={() => onPreparedChange ? onPreparedChange({ uri: 'file:///cover.jpg', contentType: 'image/jpeg', byteSize: 50 }) : onChange(null)}><Text>choose-cover</Text></Pressable>;
} }));
jest.mock('../FormTextField', () => ({ __esModule: true, default: ({ label, ...props }: any) => {
    const { TextInput } = jest.requireActual('react-native');
    return <TextInput accessibilityLabel={label} {...props} />;
} }));
jest.mock('../ui', () => ({
    ScreenHeader: () => null, ListItem: () => null, Sheet: () => null,
    IconButton: ({ onPress, accessibilityLabel }: any) => {
        const { Pressable } = jest.requireActual('react-native');
        return <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel} />;
    }, Button: ({ title, onPress, disabled }: any) => {
    const { Pressable, Text } = jest.requireActual('react-native');
    return <Pressable onPress={onPress} disabled={disabled}><Text>{title}</Text></Pressable>;
} }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children }));

beforeEach(() => {
    jest.clearAllMocks(); mockEditSlug = undefined; mockPastEvents = [];
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockSave.mockResolvedValue(mockEvent);
    mockSign.mockResolvedValue({ key: 'events/1/cover/new.jpg' });
    mockUpload.mockResolvedValue('events/1/cover/new.jpg');
});
afterEach(() => jest.restoreAllMocks());

it('retries a failed cover upload using the created event, then publishes its returned slug', async () => {
    mockSign.mockRejectedValueOnce(new Error('Offline'));
    const screen = await render(<EventFormScreen />);
    await fireEvent.changeText(screen.getByLabelText('eventForm.titleLabel'), 'Hike');
    const nextYear = new Date().getFullYear() + 1;
    await fireEvent.press(screen.getByLabelText('eventForm.dayBlockA11y'));
    await fireEvent.press(screen.getByLabelText(`eventForm.wheelYear: ${nextYear}`));
    await fireEvent.press(screen.getByText('eventForm.done'));
    await fireEvent.press(screen.getByLabelText('eventForm.timeBlockA11y'));
    await fireEvent.press(screen.getByText('eventForm.done'));
    await fireEvent.press(screen.getByText('common.continue'));
    await fireEvent.press(screen.getByText('common.continue'));
    await fireEvent.press(screen.getByText('choose-cover'));
    await fireEvent.press(screen.getByText('eventForm.publish'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect(mockSave.mock.calls[0][0].slug).toBeUndefined();
    expect(mockPublish).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('eventForm.publish'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/event/walk'));
    expect(mockSave.mock.calls[1][0].slug).toBe('walk');
    expect(mockSave.mock.calls[2][0]).toEqual({ slug: 'walk', payload: { cover_key: 'events/1/cover/new.jpg' } });
    expect(mockSign).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'walk' }));
    expect(mockPublish).toHaveBeenCalledWith('walk');
});

it('preserves the instant and event timezone when an existing start date is confirmed', async () => {
    mockEditSlug = 'walk';
    const screen = await render(<EventFormScreen />);
    await fireEvent.press(screen.getByLabelText('eventForm.dayBlockA11y'));
    await fireEvent.press(screen.getByText('eventForm.done'));
    await fireEvent.press(screen.getByLabelText('eventForm.timeBlockA11y'));
    await fireEvent.press(screen.getByText('eventForm.done'));
    await fireEvent.press(screen.getByText('eventForm.saveDraft'));
    await waitFor(() => expect(mockSave).toHaveBeenCalled());
    const payload = mockSave.mock.calls[0][0].payload;
    expect(new Date(payload.starts_at).getTime()).toBe(new Date(mockEvent.starts_at).getTime());
    expect(payload.timezone).toBe('America/Bogota');
});

it('validates per step and shows the copy-from-previous chips only when creating', async () => {
    mockPastEvents = [{ id: 1, slug: 'old', title: 'Old hike', description: null, mode: 'in_person', location: { name: 'Pance', address: null }, visibility: 'members_only', starts_at: '2020-01-01T10:00:00Z', ends_at: '2020-01-01T14:00:00Z' }];
    const screen = await render(<EventFormScreen />);
    await fireEvent.press(screen.getByText('Old hike'));
    expect(screen.getByLabelText('eventForm.titleLabel').props.value).toBe('Old hike');
    await fireEvent.press(screen.getByText('common.continue'));
    // The date was left empty, so step 1 refuses to continue.
    expect(screen.getByText('eventForm.vStart')).toBeTruthy();
    expect(screen.queryByText('eventForm.question2')).toBeNull();
});
