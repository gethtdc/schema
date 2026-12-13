/** A non-structural annotation on inline text. */
export type HTDCMark =
    | { type: "italic" }
    | { type: "bold" }
    | { type: "code" }
    | { type: "link"; href: string }
    | { type: "subscript" }
    | { type: "superscript" };

export type HTDCMarkType = HTDCMark["type"];

/** Alias kept for consumers that referred to marks as nodes. */
export type HTDCMarkNode = HTDCMark;
