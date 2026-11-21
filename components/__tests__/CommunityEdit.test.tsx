import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditCommunityScreen from '../../app/(tabs)/(home,events,communities,profile)/community/[slug]/edit';

const mockUpdate = jest.fn();
const mockBack = jest.fn();
const mockToast = jest.fn();
const mockCommunity = { name: 'Andes', description: 'Hiking', slug: 'andes', visibility: 'public_request', avatar_url: 'https://images.test/avatar.jpg', viewer: { is_owner: false, can_edit: true } };

jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ slug: 'andes' }), useRouter: () => ({ back: mockBack }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../hooks/useCommunity', () => ({
    useCommunity: () => ({ data: mockCommunity, isLoading: false }),
    useUpdateCommunity: () => ({ mutateAsync: mockUpdate, isPending: false }),
}));
jest.mock('../../hooks/useTheme', () => ({ useTheme: () => ({ tokens: {} }) }));
jest.mock('../../hooks/useThemedStyles', () => ({ useThemedStyles: () => ({}) }));
jest.mock('../../utils/labels', () => ({ visibilityLabel: (value: string) => value }));
jest.mock('../VisibilityBadge', () => ({ VisibilityBadge: () => null }));
jest.mock('../ImagePickerField', () => ({
    ImagePickerField: ({ purpose, onChange }: any) => {
        const { Pressable, Text } = jest.requireActual('react-native');
        return <Pressable onPress={() => onChange(null)}><Text>{purpose}</Text></Pressable>;
    },
}));
jest.mock('../FormTextField', () => ({ __esModule: true, default: ({ label, ...props }: any) => {
    const { TextInput } = jest.requireActual('react-native');
    return <TextInput accessibilityLabel={label} {...props} />;
} }));
jest.mock('../ui', () => ({ ScreenHeader: () => null, Notice: () => null, Skeleton: () => null, Avatar: () => null, useToast: () => ({ show: mockToast }), Button: ({ title, onPress, disabled }: any) => {
    const { Pressable, Text } = jest.requireActual('react-native');
    return <Pressable onPress={onPress} disabled={disabled}><Text>{title}</Text></Pressable>;
} }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: ({ children }: any) => children, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

beforeEach(() => { jest.clearAllMocks(); jest.spyOn(Alert, 'alert').mockImplementation(() => {}); mockUpdate.mockResolvedValue(mockCommunity); });
afterEach(() => jest.restoreAllMocks());

it('allows an administrator with can_edit to remove an existing avatar', async () => {
    const screen = await render(<EditCommunityScreen />);
    await waitFor(() => expect(screen.getByLabelText('createCommunity.nameLabel').props.value).toBe('Andes'));
    await fireEvent.press(screen.getByText('community_avatar'));
    await fireEvent.press(screen.getByText('editCommunity.submit'));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ avatar_key: null })));
    expect(mockBack).toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith('editCommunity.saved');
});

it('preserves existing images when only text changes', async () => {
    const screen = await render(<EditCommunityScreen />);
    await waitFor(() => expect(screen.getByLabelText('createCommunity.nameLabel').props.value).toBe('Andes'));
    await fireEvent.changeText(screen.getByLabelText('createCommunity.nameLabel'), 'New Andes');
    await fireEvent.press(screen.getByText('editCommunity.submit'));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    const payload = mockUpdate.mock.calls[0][0];
    expect(payload.name).toBe('New Andes');
    expect(payload).not.toHaveProperty('avatar_key');
    expect(payload).not.toHaveProperty('cover_key');
});
