import en from '../locales/en.json';
import es from '../locales/es.json';

/** The tab names follow the guide's vocabulary: plans and exploring, not "home" and "events". */
describe('tab bar labels', () => {
    it('names the tabs in Spanish', () => {
        expect(es.tabs).toMatchObject({ home: 'Mis planes', events: 'Explorar', communities: 'Comunidades', profile: 'Perfil' });
    });

    it('names the tabs in English', () => {
        expect(en.tabs).toMatchObject({ home: 'My plans', events: 'Explore', communities: 'Communities', profile: 'Profile' });
    });
});
