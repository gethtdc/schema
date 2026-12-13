import type { HTDCExtensionNode } from "./ext";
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

/** How a section begins relative to the preceding content. */
export type HTDCSectionBreak = "continuous" | "newPage" | "oddPage" | "evenPage";

/** Presentation format for page numbers in a section. */
export type HTDCPageNumberFormat =
    | "decimal"
    | "lower-alpha"
    | "upper-alpha"
    | "lower-roman"
    | "upper-roman";

/** Page-number state declared by a section. Omitted fields are inherited. */
export interface HTDCPageNumbering {
    /** Display format; changing it does not restart the counter. */
    format?: HTDCPageNumberFormat;
    /** Restart the page counter at this value. Integer ≥ 1. */
    start?: number;
    /** Whether page numbers are displayed. Defaults to inherited, then `true`. */
    include?: boolean;
}

/** Page-level behavior declared at a section boundary. */
export interface HTDCPagination {
    /** How the section begins. Default `"continuous"`. */
    break?: HTDCSectionBreak;
    /** Page-number state; absent continues the preceding state. */
    numbering?: HTDCPageNumbering;
}

export interface HTDCSectionConfig extends HTDCNodeConfig {
    /** Page breaks and page numbering for this section. */
    pagination?: HTDCPagination;
}

/** A grouping of flow blocks. */
export interface HTDCSectionNode extends HTDCBlockNodeBase {
    type: "section";
    contents: HTDCBlockNode[];
    config?: HTDCSectionConfig;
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

export type HTDCHeadingType = "heading1" | "heading2" | "heading3" | "heading4";

export interface HTDCHeadingConfig extends HTDCNodeConfig {
    /** Whether the heading participates in automatic numbering. */
    numbered?: boolean;
}

/** A structural heading, level 1 (highest) through 4 (lowest). */
export interface HTDCHeadingNode extends HTDCBlockNodeBase {
    type: HTDCHeadingType;
    contents: HTDCInlineNode[];
    config?: HTDCHeadingConfig;
}

export interface HTDCTableOfContentsConfig extends HTDCNodeConfig {
    /** Deepest heading level to include. Integer 1–4. Default `3`. */
    depth?: number;
}

/**
 * A generated table of contents. The node stores no entries; a consumer
 * computes them at render time from the document's headings.
 */
export interface HTDCTableOfContentsNode extends HTDCBlockNodeBase {
    type: "tableOfContents";
    /** Optional inline content for the title, for example "Contents". */
    title?: HTDCInlineNode[];
    config?: HTDCTableOfContentsConfig;
}

/** A block of continuous text. */
export interface HTDCParagraphNode extends HTDCBlockNodeBase {
    type: "paragraph";
    contents: HTDCInlineNode[];
    config?: HTDCNodeConfig;
}

export interface HTDCCodeBlockConfig extends HTDCNodeConfig {
    /** Language identifier for syntax highlighting, e.g. `"javascript"`. */
    language?: string;
}

/** Verbatim, preformatted text such as source code. */
export interface HTDCCodeBlockNode extends HTDCBlockNodeBase {
    type: "codeBlock";
    /** Verbatim text; spaces, tabs, and newlines are preserved. */
    value: string;
    config?: HTDCCodeBlockConfig;
}

/**
 * A footnote definition. Not rendered at its position; a `footnoteRef`
 * targets it by ID and the consumer renders its contents at the footnote
 * location chosen by the style profile.
 */
export interface HTDCFootnoteNode extends HTDCBlockNodeBase {
    type: "footnote";
    /** Required; target of a `footnoteRef`. */
    id: string;
    contents: HTDCFlowBlockNode[];
    config?: HTDCNodeConfig;
}

export type HTDCListType = "unordered" | "ordered" | "definition";

/** Ordered-list markers defined by version 1.0. */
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
    /** Ordered marker; only meaningful when `listType` is `"ordered"`. */
    marker?: HTDCOrderedListMarker;
}

/** An ordered, unordered, or definition list. */
export interface HTDCListNode extends HTDCBlockNodeBase {
    type: "list";
    listType: HTDCListType;
    contents: HTDCListItemNode[];
    config?: HTDCListConfig;
}

/** A single entry in a list. Restricted to `list.contents`. */
export interface HTDCListItemNode extends HTDCBlockNodeBase {
    type: "listItem";
    /**
     * In an unordered or ordered list, optional leading inline content
     * followed by flow block nodes. In a definition list, the inline run is
     * the required term and the flow blocks are the required description.
     * Inline nodes MUST precede block nodes.
     */
    contents: Array<HTDCInlineNode | HTDCFlowBlockNode>;
    config?: HTDCNodeConfig;
}

export interface HTDCTableConfig extends HTDCNodeConfig {
    /** Label used in numbering, e.g. `"Table"`. Default `"Table"`. */
    label?: string;
    /** Whether the table takes part in numbering. Default `true`. */
    numbered?: boolean;
}

export type HTDCTableCellScope = "row" | "col" | "rowgroup" | "colgroup";

export interface HTDCTableCellConfig extends HTDCNodeConfig {
    /** Header scope; meaningful only on `tableHeaderCell`. */
    scope?: HTDCTableCellScope;
    /** Number of columns the cell occupies. Integer ≥ 1. Default `1`. */
    colspan?: number;
    /** Number of rows the cell occupies. Integer ≥ 1. Default `1`. */
    rowspan?: number;
}

/** A table: row groups, rows, and header or data cells. */
export interface HTDCTableNode extends HTDCBlockNodeBase {
    type: "table";
    contents: HTDCTableSectionNode[];
    caption?: HTDCInlineNode[];
    config?: HTDCTableConfig;
}

/** A header row group. Restricted to `table.contents`. */
export interface HTDCTableHeadNode extends HTDCBlockNodeBase {
    type: "tableHead";
    contents: HTDCTableRowNode[];
}

/** A body row group. Restricted to `table.contents`. */
export interface HTDCTableBodyNode extends HTDCBlockNodeBase {
    type: "tableBody";
    contents: HTDCTableRowNode[];
}

/** A footer row group. Restricted to `table.contents`. */
export interface HTDCTableFootNode extends HTDCBlockNodeBase {
    type: "tableFoot";
    contents: HTDCTableRowNode[];
}

export type HTDCTableSectionNode =
    | HTDCTableHeadNode
    | HTDCTableBodyNode
    | HTDCTableFootNode;

/** A table row. Restricted to a row group's `contents`. */
export interface HTDCTableRowNode extends HTDCBlockNodeBase {
    type: "tableRow";
    contents: HTDCTableCellNode[];
}

/** A header cell. Restricted to `tableRow.contents`. */
export interface HTDCTableHeaderCellNode extends HTDCBlockNodeBase {
    type: "tableHeaderCell";
    contents: Array<HTDCInlineNode | HTDCFlowBlockNode>;
    config?: HTDCTableCellConfig;
}

/** A data cell. Restricted to `tableRow.contents`. */
export interface HTDCTableDataCellNode extends HTDCBlockNodeBase {
    type: "tableDataCell";
    contents: Array<HTDCInlineNode | HTDCFlowBlockNode>;
    config?: HTDCTableCellConfig;
}

export type HTDCTableCellNode = HTDCTableHeaderCellNode | HTDCTableDataCellNode;

/** BibTeX entry types accepted in version 1.0. */
export type HTDCBibtexEntryType =
    | "article"
    | "book"
    | "booklet"
    | "conference"
    | "inbook"
    | "incollection"
    | "inproceedings"
    | "manual"
    | "mastersthesis"
    | "misc"
    | "phdthesis"
    | "proceedings"
    | "techreport"
    | "unpublished";

/**
 * BibTeX field names mapped to plain strings. The listed names have their
 * BibTeX meanings; additional lower-case field names are allowed.
 */
export interface HTDCBibliographyFields {
    author?: string;
    editor?: string;
    title?: string;
    year?: string;
    journal?: string;
    booktitle?: string;
    publisher?: string;
    address?: string;
    edition?: string;
    volume?: string;
    number?: string;
    pages?: string;
    month?: string;
    note?: string;
    url?: string;
    doi?: string;
    isbn?: string;
    issn?: string;
    school?: string;
    institution?: string;
    organization?: string;
    howpublished?: string;
    chapter?: string;
    series?: string;
    type?: string;
    eprint?: string;
    eprinttype?: string;
    urldate?: string;
    language?: string;
    crossref?: string;
    [field: string]: string | undefined;
}

/** A single BibTeX-based bibliography entry. Restricted to `bibliography.contents`. */
export interface HTDCBibliographyEntryNode extends HTDCBlockNodeBase {
    type: "bibliographyEntry";
    /** BibTeX citation key; unique across the document. */
    key: string;
    /** BibTeX entry type. */
    entryType: HTDCBibtexEntryType;
    /** BibTeX field names mapped to plain strings. */
    fields: HTDCBibliographyFields;
    config?: HTDCNodeConfig;
}

/** A structured bibliography. */
export interface HTDCBibliographyNode extends HTDCBlockNodeBase {
    type: "bibliography";
    contents: HTDCBibliographyEntryNode[];
    config?: HTDCNodeConfig;
}

export interface HTDCImageConfig extends HTDCNodeConfig {
    /** Width as a fraction of the text column: greater than 0 and at most 1. */
    width?: number;
}

/** An image interspersed in the flow. */
export interface HTDCImageNode extends HTDCBlockNodeBase {
    type: "image";
    src: string;
    alt?: string;
    config?: HTDCImageConfig;
}

export interface HTDCBreakConfig extends HTDCNodeConfig {
    /** Number of consecutive line breaks. Integer ≥ 1. Default `1`. */
    count?: number;
}

/** An explicit line break. */
export interface HTDCLineBreakNode extends HTDCBlockNodeBase {
    type: "lineBreak";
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
    | HTDCTableOfContentsNode
    | HTDCParagraphNode
    | HTDCCodeBlockNode
    | HTDCFootnoteNode
    | HTDCListNode
    | HTDCListItemNode
    | HTDCTableNode
    | HTDCTableSectionNode
    | HTDCTableRowNode
    | HTDCTableCellNode
    | HTDCBibliographyNode
    | HTDCBibliographyEntryNode
    | HTDCImageNode
    | HTDCLineBreakNode
    | HTDCThematicBreakNode
    | HTDCExtensionNode;

export type HTDCASTNode = HTDCBlockNode | HTDCInlineNode;

/**
 * A block node that may appear in flow positions, including the contents of
 * a `listItem` or table cell after any leading inline content.
 */
export type HTDCFlowBlockNode =
    | HTDCSectionNode
    | HTDCAbstractNode
    | HTDCBlockquoteNode
    | HTDCFigureNode
    | HTDCHeadingNode
    | HTDCTableOfContentsNode
    | HTDCParagraphNode
    | HTDCCodeBlockNode
    | HTDCFootnoteNode
    | HTDCListNode
    | HTDCTableNode
    | HTDCBibliographyNode
    | HTDCImageNode
    | HTDCLineBreakNode
    | HTDCThematicBreakNode
    | HTDCExtensionNode;

/** Block nodes that hold other block nodes. */
export type HTDCContainerNode =
    | HTDCSectionNode
    | HTDCAbstractNode
    | HTDCBlockquoteNode
    | HTDCFigureNode
    | HTDCFootnoteNode
    | HTDCListNode
    | HTDCTableNode
    | HTDCTableSectionNode
    | HTDCTableRowNode
    | HTDCBibliographyNode;
