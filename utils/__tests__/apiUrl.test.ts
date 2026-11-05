import { apiBaseUrl } from '../apiUrl';

describe('versioned API base', () => {
    it.each([
        ['https://api.example.test', 'https://api.example.test/api/v1'],
        ['https://api.example.test/api/', 'https://api.example.test/api/v1'],
        ['https://api.example.test/api/v1/', 'https://api.example.test/api/v1'],
        ['https://api.example.test/api/v2', 'https://api.example.test/api/v2'],
        [undefined, '/api/v1'],
    ])('normalizes %s without duplicating the API prefix', (input, expected) => {
        expect(apiBaseUrl(input)).toBe(expected);
    });
});
