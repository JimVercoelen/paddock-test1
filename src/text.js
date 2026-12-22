export const cleanText = (text) => text.normalize('NFC').trim().replace(/\s+/g, ' ');
