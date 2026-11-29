import type { User } from '../types';

/** Egyptian mobile (01xxxxxxxxx) or an international number that starts with + and the country code. */
export const isValidPhone = (phone?: string) => /^(01[0125]\d{8}|\+[1-9]\d{7,14})$/.test(String(phone || '').replace(/[\s-]/g, ''));
/** At least two words: first name and family name. */
export const isFullName = (name?: string) => String(name || '').trim().split(/\s+/).filter(Boolean).length >= 2;
/** Students must have a two-part name and a valid phone, however they signed up (email or Google). */
export const needsProfileCompletion = (user: User | null | undefined) => !!user && user.role !== 'admin' && (!isFullName(user.name) || !isValidPhone(user.phone));
