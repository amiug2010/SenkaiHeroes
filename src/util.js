export const $ = id => document.getElementById(id);
export const fmt = v => (Math.round(v*10)/10).toString().replace('.', ',');
export const hex = c => '#' + c.toString(16).padStart(6, '0');
