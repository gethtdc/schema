import type { HTDCBreakConfig } from "./blocks";
import type { HTDCMark } from "./marks";

/** Inline text, optionally carrying a flat set of marks. */
export interface HTDCTextNode {
    type: "text";
    value: string;
    /** Applied to the whole text node; omitted when there are no marks. */
    marks?: HTDCMark[];
}

/**
 * An explicit line break inside inline content. The same node type is also a
 * flow node; its position determines whether it breaks a line or separates
 * blocks.
 */
export interface HTDCInlineLineBreakNode {
    type: "lineBreak";
    /** Number of consecutive line breaks. Integer ≥ 1. Default `1`. */
    config?: HTDCBreakConfig;
}

/** The kind of text a reference resolves to. */
export type HTDCRefFormat = "label" | "number" | "title";

/** A cross-reference to a referenceable block, resolved to text at render time. */
export interface HTDCRefNode {
    type: "ref";
    /** ID of a `section`, `heading1`–`heading4`, `figure`, or `table`. */
    target: string;
    /** Default `"label"`. */
    format?: HTDCRefFormat;
    /** Applied to the resolved text; omitted when there are no marks. */
    marks?: HTDCMark[];
}

/** The kind of text a citation resolves to. */
export type HTDCCitationFormat = "numeric" | "author-year" | "key";

/** A citation of one or more bibliography entries, resolved to text at render time. */
export interface HTDCCitationNode {
    type: "citation";
    /** Non-empty list of bibliography keys; each must exist in a bibliography. */
    keys: string[];
    /** Default `"numeric"`. */
    format?: HTDCCitationFormat;
    /** Applied to the resolved text; omitted when there are no marks. */
    marks?: HTDCMark[];
}

/** A footnote marker, resolved to the footnote's number at render time. */
export interface HTDCFootnoteRefNode {
    type: "footnoteRef";
    /** ID of a `footnote` definition. */
    target: string;
    /** Applied to the marker; omitted when there are no marks. */
    marks?: HTDCMark[];
}

/** Inline nodes defined by the schema. */
export type HTDCInlineNode =
    | HTDCTextNode
    | HTDCInlineLineBreakNode
    | HTDCRefNode
    | HTDCCitationNode
    | HTDCFootnoteRefNode;
