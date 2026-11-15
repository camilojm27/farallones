import fs from 'fs';
import path from 'path';

/**
 * Screens and components read every color from the theme. A literal slips
 * past both modes at once, so this scan backs up the eslint rule (which a
 * disable comment could silence).
 */

const ROOT = path.resolve(__dirname, '../..');
const SCANNED = ['app', 'components'];
const LITERAL = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![-\w])|rgba?\(|hsla?\(/;

function sourceFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            return entry.name === '__tests__' ? [] : sourceFiles(full);
        }
        return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
    });
}

describe('color literals', () => {
    it('never appear in app/ or components/', () => {
        const offenders = SCANNED.flatMap((dir) => sourceFiles(path.join(ROOT, dir))).flatMap((file) =>
            fs
                .readFileSync(file, 'utf8')
                .split('\n')
                .map((line, index) => ({ line, index }))
                .filter(({ line }) => LITERAL.test(line))
                .map(({ line, index }) => `${path.relative(ROOT, file)}:${index + 1}: ${line.trim()}`),
        );

        expect(offenders).toEqual([]);
    });
});
