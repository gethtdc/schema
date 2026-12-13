import type { HTDCBlockNode } from "./blocks";
import type { HTDCMeta } from "./meta";

/** An HTDC Document (HTDC Doc): `schemaVersion`, `meta`, and `root`. */
export interface HTDCDoc {
    schemaVersion: string;
    meta: HTDCMeta;
    root: HTDCBlockNode[];
    [key: string]: any;
}
