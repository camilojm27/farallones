import i18n from '../i18n';
import { formatDate } from './formatDate';
import { countryName, docTypeLabel, fieldLabel, profileFieldOptionLabel, shapeKeyLabel, vehicleTypeLabel } from './labels';
import type {
    IdentityDocument,
    ProfileFieldDefinition,
    RegistrationRequirement,
    UserVehicle,
} from '../types';

/**
 * The profile keeps, once, the data that communities and outings ask for, so
 * joining or registering is one tap. This module decides how that data is
 * grouped on the screen, which of it counts as missing and how a stored value
 * reads for a person ("1 de enero de 1990", not "1990-01-01").
 */

/** The groups the catalog fields are shown in, by purpose. Contact and documents are not catalog fields. */
export type ProfileFieldGroup = 'personal' | 'safety';

/** Fields that help someone take care of you on an outing. Everything else is personal. */
const SAFETY_ORDER = [
    'blood_type',
    'emergency_contact',
    'health_coverage',
    'dietary_restrictions',
    'allergies',
    'medical_notes',
];

const PERSONAL_ORDER = ['birth_date', 'gender', 'sexual_orientation'];

/**
 * What outings ask for most often. A missing one is listed in the block at the
 * top of the profile, in this order; the identity document comes last.
 */
export const COMMONLY_ASKED = ['birth_date', 'blood_type', 'emergency_contact', 'health_coverage'];

/** The key the missing-data flow uses for "you have no identity document yet". */
export const DOCUMENT_STEP = 'identity_document';

export function profileFieldGroup(fieldKey: string): ProfileFieldGroup {
    return SAFETY_ORDER.includes(fieldKey) ? 'safety' : 'personal';
}

function rank(order: string[], key: string): number {
    const index = order.indexOf(key);
    return index === -1 ? order.length : index;
}

/** The catalog split by purpose, each group in a fixed reading order (unknown fields last, by name). */
export function groupProfileFields(
    definitions: ProfileFieldDefinition[],
): Record<ProfileFieldGroup, ProfileFieldDefinition[]> {
    const groups: Record<ProfileFieldGroup, ProfileFieldDefinition[]> = { personal: [], safety: [] };
    for (const def of definitions) {
        if (def.data_type === 'identity_document') continue; // documents have their own section
        groups[profileFieldGroup(def.field_key)].push(def);
    }
    const sortBy = (order: string[]) => (a: ProfileFieldDefinition, b: ProfileFieldDefinition) =>
        rank(order, a.field_key) - rank(order, b.field_key) || a.field_key.localeCompare(b.field_key);
    groups.personal.sort(sortBy(PERSONAL_ORDER));
    groups.safety.sort(sortBy(SAFETY_ORDER));
    return groups;
}

/** True when a stored value says something: not null, not blank, not an empty list or object. */
export function hasProfileValue(value: unknown): boolean {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim() !== '';
    if (Array.isArray(value)) return value.some(hasProfileValue);
    if (typeof value === 'object') return Object.values(value as object).some(hasProfileValue);
    return true;
}

export interface MissingProfileData {
    /** Catalog fields commonly asked for that have no value, in asking order. */
    fields: ProfileFieldDefinition[];
    /** No identity document saved yet. */
    needsDocument: boolean;
    /** Everything the block counts, as the steps of the completion flow. */
    steps: string[];
}

/**
 * What the "Te faltan N datos" block counts. Only fields the backend offers in
 * this person's catalog can be missing, so a field that does not apply to
 * their country is never asked for.
 */
export function missingProfileData(
    definitions: ProfileFieldDefinition[],
    values: Record<string, unknown>,
    documentCount: number,
): MissingProfileData {
    const byKey = new Map(definitions.map((def) => [def.field_key, def]));
    const fields = COMMONLY_ASKED.map((key) => byKey.get(key)).filter(
        (def): def is ProfileFieldDefinition => !!def && !hasProfileValue(values[def.field_key]),
    );
    const needsDocument = documentCount === 0;
    return {
        fields,
        needsDocument,
        steps: [...fields.map((def) => def.field_key), ...(needsDocument ? [DOCUMENT_STEP] : [])],
    };
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/;

/**
 * A stored calendar day ("1990-01-01") in the person's language. It is read as
 * local noon, so a time zone west of UTC never turns it into the day before.
 */
export function formatProfileDate(value: string): string {
    const match = ISO_DAY.exec(value);
    if (!match) return value;
    return formatDate(`${match[1]}-${match[2]}-${match[3]}T12:00:00`);
}

function joinList(values: unknown[]): string {
    return values
        .filter(hasProfileValue)
        .map((v) => String(v).trim())
        .join(', ');
}

/** "Luz Pérez (madre), +57 300 999 8877" — who to call, then the number. */
function formatContact(value: Record<string, unknown>): string {
    const name = typeof value.name === 'string' ? value.name.trim() : '';
    const relationship = typeof value.relationship === 'string' ? value.relationship.trim() : '';
    const phone = typeof value.phone === 'string' ? value.phone.trim() : '';
    const who = [name, relationship && (name ? `(${relationship})` : relationship)].filter(Boolean).join(' ');
    const known = new Set(['name', 'relationship', 'phone']);
    const rest = Object.entries(value)
        .filter(([key, v]) => !known.has(key) && hasProfileValue(v))
        .map(([key, v]) => `${shapeKeyLabel(key)}: ${String(v)}`);
    return [who, phone, ...rest].filter(Boolean).join(', ');
}

/**
 * A stored value as a person reads it, or null when there is nothing to show
 * (the row then says "Sin completar"). Dates use the locale's long form,
 * enum codes their label, lists are joined with commas and structured values
 * become one short line.
 */
export function formatProfileValue(
    def: Pick<ProfileFieldDefinition, 'field_key' | 'data_type'>,
    value: unknown,
): string | null {
    if (!hasProfileValue(value)) return null;
    if (typeof value === 'boolean') return i18n.t(value ? 'extraData.yes' : 'extraData.no');
    if (Array.isArray(value)) return joinList(value);
    if (typeof value === 'object') return formatContact(value as Record<string, unknown>);
    const text = String(value).trim();
    if (def.data_type === 'date') return formatProfileDate(text);
    if (def.data_type === 'country' || def.field_key === 'country_code') return countryName(text);
    if (def.data_type === 'enum' || def.data_type === 'select' || def.data_type === 'radio') {
        return profileFieldOptionLabel(def.field_key, text);
    }
    return text;
}

/** A catalog field as the requirement `DynamicProfileField` renders. */
export function definitionToRequirement(def: ProfileFieldDefinition, value: unknown): RegistrationRequirement {
    const rules = def.validation_rules ?? {};
    const enumOpts = (rules as { enum?: unknown }).enum;
    return {
        type: 'global',
        field_key: def.field_key,
        custom_field_id: null,
        label: fieldLabel(def.i18n_label_key, def.field_key),
        is_required: false,
        verification_level: 'self_declared',
        display_order: 0,
        constraints: {},
        data_type: def.data_type,
        options: def.data_type === 'enum' && Array.isArray(enumOpts) ? (enumOpts as string[]) : null,
        // The section says once who sees these fields; the editor does not repeat it.
        is_pii: false,
        validation_rules: rules,
        already_satisfied: hasProfileValue(value),
        current_value: value,
    };
}

/** "Cédula de ciudadanía" for a document row's title. */
export function documentTitle(doc: Pick<IdentityDocument, 'document_type'>): string {
    return docTypeLabel(doc.document_type);
}

/** "Número 1.234.567, de Colombia. Es tu documento principal." */
export function documentDetail(
    doc: Pick<IdentityDocument, 'document_number' | 'country_code' | 'is_primary' | 'verified_at'>,
): string {
    const sentences = [
        i18n.t('profile.docNumberSentence', {
            number: doc.document_number,
            country: countryName(doc.country_code),
        }),
    ];
    if (doc.is_primary) sentences.push(i18n.t('profile.docPrimarySentence'));
    if (doc.verified_at) sentences.push(i18n.t('profile.docVerifiedSentence'));
    return sentences.join(' ');
}

/** "Carro para 4 pasajeros. Mazda 3, 2019, rojo." */
export function vehicleDetail(vehicle: Pick<UserVehicle, 'vehicle_type' | 'capacity' | 'make' | 'model' | 'year' | 'color'>): string {
    const kind = i18n.t('profile.vehicleSentence', {
        kind: vehicleTypeLabel(vehicle.vehicle_type),
        count: vehicle.capacity,
    });
    const model = [vehicle.make, vehicle.model].filter(hasProfileValue).join(' ');
    const extra = [model, vehicle.year ? String(vehicle.year) : '', vehicle.color ?? '']
        .filter(hasProfileValue)
        .join(', ');
    return extra ? `${kind} ${extra.charAt(0).toUpperCase()}${extra.slice(1)}.` : kind;
}
