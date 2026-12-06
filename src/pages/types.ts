export interface Page { el: HTMLElement; destroy?: () => void }
export const go = (path: string) => { location.hash = '#' + path; };
