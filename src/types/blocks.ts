import type { HTDCExtNode } from "./ext";
import type { HTDCInlineNode } from "./inlines";

/** Options shared by every block node. Unknown keys are ignored. */
export interface HTDCNodeConfig {
    /** Present on screen, excluded from print by the style profile. */
    screenOnly?: boolean;
    [key: string]: any;
}

/** Fields shared by every block node. */
export interface HTDCBlockNodeBase {
    type: string;
    id?: string;
    config?: HTDCNodeConfig;
}

/** A grouping of flow blocks. */
export interface HTDCSectionNode extends HTDCBlockNodeBase {
    type: "section";
    contents: HTDCBlockNode[];
}

/** A document abstract. */
export interface HTDCAbstractNode extends HTDCBlockNodeBase {
    type: "abstract";
    contents: HTDCBlockNode[];
}

export interface HTDCBlockquoteConfig extends HTDCNodeConfig {
    /** Plain-string source of the quotation. */
    attribution?: string;
}

/** A quotation from another source. */
export interface HTDCBlockquoteNode extends HTDCBlockNodeBase {
    type: "blockquote";
    contents: HTDCBlockNode[];
    config?: HTDCBlockquoteConfig;
}

export interface HTDCFigureConfig extends HTDCNodeConfig {
    /** Label used in numbering, e.g. `"Figure"`. Default `"Figure"`. */
    label?: string;
    /** Whether the figure takes part in numbering. Default `true`. */
    numbered?: boolean;
}

/** A block of content with an optional caption and number. */
export interface HTDCFigureNode extends HTDCBlockNodeBase {
    type: "figure";
    contents: HTDCBlockNode[];
    caption?: HTDCInlineNode[];
    config?: HTDCFigureConfig;
}

export type HTDCHeadingType = "h1" | "h2" | "h3" | "h4";

export interface HTDCHeadingConfig extends HTDCNodeConfig {
    /** Whether the heading participates in automatic numbering. */
    enum?: boolean;
}

/** A structural heading, level 1 (highest) through 4 (lowest). */
export interface HTDCHeadingNode extends HTDCBlockNodeBase {
    type: HTDCHeadingType;
    contents: HTDCInlineNode[];
    config?: HTDCHeadingConfig;
}

/** A block of continuous text. */
export interface HTDCParagraphNode extends HTDCBlockNodeBase {
    type: "p";
    contents: HTDCInlineNode[];
    config?: HTDCNodeConfig;
}

export type HTDCListType = "ul" | "ol" | "dl";

/** Ordered markers defined by `02-blocks.md` §5.3. */
export type HTDCOrderedListMarker =
    | "decimal"
    | "decimal-parenthesis"
    | "lower-alpha"
    | "lower-alpha-parenthesis"
    | "upper-alpha"
    | "upper-alpha-parenthesis"
    | "lower-roman"
    | "lower-roman-parenthesis"
    | "upper-roman"
    | "upper-roman-parenthesis"
    | "hierarchical-decimal";

export interface HTDCListConfig extends HTDCNodeConfig {
    /** Counter start for ordered lists. Default `1`. */
    start?: number;
    /** Ordered marker; only meaningful when `listType` is `"ol"`. */
    marker?: HTDCOrderedListMarker;
}

/** An ordered, unordered, or definition list. */
export interface HTDCListNode extends HTDCBlockNodeBase {
    type: "list";
    listType: HTDCListType;
    contents: HTDCItemNode[];
    config?: HTDCListConfig;
}

/** A single entry in a list. Restricted to `list.contents`. */
export interface HTDCItemNode extends HTDCBlockNodeBase {
    type: "item";
    /** Inline content, optionally followed by one nested list. */
    contents: Array<HTDCInlineNode | HTDCListNode>;
    config?: HTDCNodeConfig;
}

export interface HTDCImageConfig extends HTDCNodeConfig {
    /** Width as a fraction of the text column: greater than 0 and at most 1. */
    width?: number;
}

/** An image interspersed in the flow. */
export interface HTDCImageNode extends HTDCBlockNodeBase {
    type: "img";
    src: string;
    alt?: string;
    config?: HTDCImageConfig;
}

export interface HTDCBreakConfig extends HTDCNodeConfig {
    /** Number of consecutive line breaks. Integer ≥ 1. Default `1`. */
    count?: number;
}

/** An explicit line break. */
export interface HTDCBreakNode extends HTDCBlockNodeBase {
    type: "br";
    config?: HTDCBreakConfig;
}

/** A thematic break between blocks. */
export interface HTDCThematicBreakNode extends HTDCBlockNodeBase {
    type: "thematicBreak";
}

/** A block node in the document AST. */
export type HTDCBlockNode =
    | HTDCSectionNode
    | HTDCAbstractNode
    | HTDCBlockquoteNode
    | HTDCFigureNode
    | HTDCHeadingNode
    | HTDCParagraphNode
    | HTDCListNode
    | HTDCItemNode
    | HTDCImageNode
    | HTDCBreakNode
    | HTDCThematicBreakNode
    | HTDCExtNode;

export type HTDCASTNode = HTDCBlockNode | HTDCInlineNode;

/** Block nodes that hold other block nodes. */
export type HTDCContainerNode =
    | HTDCSectionNode
    | HTDCAbstractNode
    | HTDCBlockquoteNode
    | HTDCFigureNode
    | HTDCListNode;
