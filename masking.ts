/** Display-time masking. The stored record is never changed. */
export const maskEmail = (s: string) => s.replace(/([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1•••$2');
export const maskIban = (s: string) => s.replace(/\b([A-Z]{2}\d{2})(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g, '$1 •••• ••••');
export const maskPhone = (s: string) => s.replace(/(\+\d{2})[\d\s()/-]{6,}(\d{2})/g, '$1 ••• •• $2');
export const maskText = (s: string) => maskPhone(maskIban(maskEmail(s)));
export const masker = (on: boolean) => (s: string) => (on ? maskText(s) : s);
