import { findCountry } from '../constants/countries';
import { dialable } from './extraData';

/**
 * A stored phone as an international number for `tel:`, `sms:` and
 * WhatsApp links: "310 555 0142" from a Colombian account is +573105550142.
 * A number already written with "+" is kept as it is.
 */
export function internationalNumber(phone: string | null | undefined, countryCode: string | null | undefined): string {
    const raw = phone ? dialable(phone) : '';
    if (!raw || raw.startsWith('+')) return raw;
    const prefix = findCountry(countryCode)?.dial_code ?? '';
    if (!prefix) return raw;
    return raw.startsWith(prefix.slice(1)) ? `+${raw}` : `${prefix}${raw}`;
}

export const callUrl = (number: string) => `tel:${number}`;
export const smsUrl = (number: string) => `sms:${number}`;
export const whatsAppUrl = (number: string) => `https://wa.me/${number.replace(/\D/g, '')}`;
