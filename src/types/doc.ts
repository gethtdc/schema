import type { HTDCMeta } from "./meta";

export interface HTDCDoc {
    schemaVersion: string,
    meta: HTDCMeta,
    root: [],
    [key: string]: any
}