import type { TFunction } from 'i18next';
import type { RegistrationRequirement } from '../types';

/**
 * Shared by the community join request and the invite screen (FARA-68):
 * local values per requirement, client-side required checks, the
 * `extra_data` body, and mapping a 422 `missing_fields[]` back to fields.
 */

export type DynamicValue = string | number | string[] | Record<string, string> | null | undefined;

/** Stable local key: globals by field_key, customs by id. */
export function fieldId(field: Pick<RegistrationRequirement, 'field_key' | 'custom_field_id'>): string {
    return field.field_key ?? `custom:${field.custom_field_id}`;
}

export function isPresent(value: unknown): boolean {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.values(value as object).some((v) => isPresent(v));
    return true;
}

/** `profile.fields.blood_type.label` → `Blood Type` (used inside error copy). */
export function requirementLabel(field: Pick<RegistrationRequirement, 'label'>): string {
    return field.label
        .replace(/^profile\.fields\./, '')
        .replace(/\.label$/, '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Errors for required fields still empty, keyed by `fieldId`. */
export function requiredFieldErrors(
    pendingFields: RegistrationRequirement[],
    values: Record<string, DynamicValue>,
    t: TFunction,
): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const field of pendingFields) {
        const id = fieldId(field);
        if (field.is_required && !isPresent(values[id])) {
            errors[id] = t('join.fieldRequired', { field: requirementLabel(field) });
        }
    }
    return errors;
}

/** Body `extra_data`: globals by field_key, customs under `custom_fields[slug]`. */
export function buildExtraData(
    pendingFields: RegistrationRequirement[],
    values: Record<string, DynamicValue>,
): Record<string, unknown> {
    const extraData: Record<string, unknown> = {};
    const customFields: Record<string, unknown> = {};

    for (const field of pendingFields) {
        const value = values[fieldId(field)];
        if (!isPresent(value)) continue;

        if (field.field_key) {
            extraData[field.field_key] = value;
        } else if (field.custom_field_slug) {
            customFields[field.custom_field_slug] = value;
        }
    }

    if (Object.keys(customFields).length > 0) {
        extraData.custom_fields = customFields;
    }

    return extraData;
}

/** A 422 `missing_fields[]` as field errors; empty when there is none. */
export function missingFieldErrors(missing: unknown, t: TFunction): Record<string, string> {
    if (!Array.isArray(missing)) return {};
    const errors: Record<string, string> = {};
    for (const item of missing) {
        errors[fieldId(item)] = t('join.dataRequired');
    }
    return errors;
}
