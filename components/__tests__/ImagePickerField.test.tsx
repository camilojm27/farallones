import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ImagePickerField } from '../ImagePickerField';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../hooks/useImageUpload', () => ({ useImageUpload: () => ({ pick: jest.fn(), reset: jest.fn(), isUploading: false, error: null, localUri: null }) }));
jest.mock('../../hooks/useTheme', () => ({ useTheme: () => ({ tokens: {} }) }));
jest.mock('../../hooks/useThemedStyles', () => ({ useThemedStyles: () => ({}) }));
jest.mock('../ui/Icon', () => ({ Icon: () => null }));

it('removing an existing image hides its preview and reports an explicit null', async () => {
    const onChange = jest.fn();
    const screen = await render(<ImagePickerField label="Cover" purpose="community_cover" community="andes" currentUrl="https://images.test/cover.jpg" onChange={onChange} />);
    expect(screen.getByLabelText('Cover').props.source.uri).toBe('https://images.test/cover.jpg');
    await fireEvent.press(screen.getByText('image.remove'));
    expect(onChange).toHaveBeenCalledWith(null);
    expect(screen.queryByLabelText('Cover')).toBeNull();
    expect(screen.queryByText('image.remove')).toBeNull();
});
