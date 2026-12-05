import type { HTDCMark } from "./marks";

/** Inline text, optionally carrying a flat set of marks. */
export interface HTDCTextNode {
    type: "text";
    value: string;
    /** Applied to the whole text node; omitted when there are no marks. */
    marks?: HTDCMark[];
}

/** Inline nodes defined by the schema. Only text is produced today. */
export type HTDCInlineNode = HTDCTextNode;
