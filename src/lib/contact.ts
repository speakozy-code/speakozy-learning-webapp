/** Academy contact details — the only place they are written. */
export const CONTACT_WHATSAPP = '201091060951';
export const CONTACT_EMAIL = 'speakozy@gmail.com';
export const waLink = (text?: string) => `https://wa.me/${CONTACT_WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const mailLink = () => `mailto:${CONTACT_EMAIL}`;
