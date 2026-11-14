import i18n from '../i18n';
import {
    countryName,
    docTypeLabel,
    fieldLabel,
    profileFieldOptionLabel,
    shapeKeyLabel,
} from './labels';

/**
 * Turns an `extra_data` snapshot (event registration or join request) into
 * label/value rows for a reviewer. Global field keys use their catalog label,
 * the same way the verification queue does; structured values (emergency
 * contact, identity document) become one sub-row per part, so nothing ever
 * renders as `[object Object]`.
 */

export interface ExtraDataPart {
    key: string;
    label: string;
    value: string;
    /** Dialable number, set for phone parts. */
    phone?: string;
}

export interface ExtraDataRow {
    key: string;
    label: string;
    /** Set for scalar and list values. */
    value?: string;
    phone?: string;
    /** Set for object values. */
    parts?: ExtraDataPart[];
}

const isPhoneKey = (key: string) => /phone/i.test(key);

/** Strips everything but digits and a leading `+`, for a `tel:` URL. */
export function dialable(phone: string): string {
    const trimmed = phone.trim();
    const digits = trimmed.replace(/\D/g, '');
    return trimmed.startsWith('+') ? `+${digits}` : digits;
}

function isEmpty(value: unknown): boolean {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim() === '';
    if (Array.isArray(value)) return value.every(isEmpty);
    if (typeof value === 'object') return Object.values(value as object).every(isEmpty);
    return false;
}

function scalar(value: unknown): string {
    if (typeof value === 'boolean') return value ? i18n.t('extraData.yes') : i18n.t('extraData.no');
    return String(value);
}

/** Any value as readable text: lists joined, objects as `part: value` pairs. */
function flatten(value: unknown): string {
    if (Array.isArray(value)) {
        return value.filter((v) => !isEmpty(v)).map(flatten).join(', ');
    }
    if (value !== null && typeof value === 'object') {
        return Object.entries(value as Record<string, unknown>)
            .filter(([, v]) => !isEmpty(v))
            .map(([k, v]) => `${shapeKeyLabel(k)}: ${flatten(v)}`)
            .join(' · ');
    }
    return scalar(value);
}

/** A field's own value, translated when it is a known enum option (`male` → `Masculino`). */
function fieldValue(fieldKey: string, value: unknown): string {
    if (typeof value === 'string' && i18n.exists(`enums.profileFields.${fieldKey}.${value}`)) {
        return profileFieldOptionLabel(fieldKey, value);
    }
    return flatten(value);
}

function partValue(key: string, value: unknown): string {
    if (typeof value === 'string' && key === 'document_type') return docTypeLabel(value);
    if (typeof value === 'string' && key === 'country_code') return countryName(value);
    return flatten(value);
}

export function extraDataRows(data: Record<string, unknown> | null | undefined): ExtraDataRow[] {
    if (!data) return [];
    return Object.entries(data)
        .filter(([, value]) => !isEmpty(value))
        .map(([key, value]): ExtraDataRow => {
            // identity_document is a virtual field outside the profile catalog.
            const label = fieldLabel(
                `profile.fields.${key}.label`,
                key === 'identity_document' ? i18n.t('extraData.identityDocument') : undefined,
            );
            if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
                const parts = Object.entries(value as Record<string, unknown>)
                    .filter(([, v]) => !isEmpty(v))
                    .map(([partKey, partVal]): ExtraDataPart => {
                        const text = partValue(partKey, partVal);
                        return {
                            key: partKey,
                            label: shapeKeyLabel(partKey),
                            value: text,
                            ...(isPhoneKey(partKey) && typeof partVal === 'string' ? { phone: dialable(partVal) } : {}),
                        };
                    });
                return { key, label, parts };
            }
            const text = fieldValue(key, value);
            return {
                key,
                label,
                value: text,
                ...(isPhoneKey(key) && typeof value === 'string' ? { phone: dialable(value) } : {}),
            };
        });
}
