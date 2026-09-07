import { chrome } from '../chrome';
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
