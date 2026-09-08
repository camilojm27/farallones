import { chrome, floatingNavBottom } from '../chrome';
import { PALETTES } from '../tokens';

describe('chrome', () => {
    it('describes every palette', () => {
        expect(Object.keys(chrome).sort()).toEqual([...PALETTES].sort());
    });

    it('gives each palette its own navigation posture', () => {
        expect(chrome.aventura.nav).toBe('floating');
        expect(chrome.sobrio.nav).toBe('anchored');
    });

    it('keeps the hand-drawn ridge out of Sobrio', () => {
        expect(chrome.aventura.navRidge).toBe(true);
        expect(chrome.sobrio.navRidge).toBe(false);
    });

    it('labels the tabs wherever the ornament is gone', () => {
        // Sobrio drops the ridge, so the destinations have to name themselves.
        expect(chrome.sobrio.navLabels).toBe(true);
    });
});

describe('floatingNavBottom', () => {
    it('leaves full air where the system reserves little', () => {
        // No system bar, and iOS phones without a home indicator.
        expect(floatingNavBottom(0)).toBe(24);
        // Android gesture navigation.
        expect(floatingNavBottom(16)).toBe(40);
    });

    it('leans closer where the system bar is tall', () => {
        // Android three-button navigation reserves about 48dp; with the full
        // 24px gap the pill would sit 72px up and read as floating too high.
        expect(floatingNavBottom(48)).toBe(60);
        // The iOS home indicator.
        expect(floatingNavBottom(34)).toBe(46);
    });

    it('always clears the system navigation', () => {
        for (const inset of [0, 8, 16, 24, 30, 31, 34, 48, 56]) {
            expect(floatingNavBottom(inset)).toBeGreaterThan(inset);
        }
    });
});
