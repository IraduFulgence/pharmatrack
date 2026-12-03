export declare const MIN_SELF_REGISTRATION_AGE = 18;
export declare const APP_TIME_ZONE: string;
export declare const todayIso: (timeZone?: string, now?: Date) => string;
export declare const isRealDate: (iso: string) => boolean;
export declare const ageOn: (dobIso: string, today?: string) => number;
export declare const birthdayAtAge: (dobIso: string, years: number) => string;
export declare const birthYearFromRwandanNid: (nid: string | null | undefined) => number | null;
