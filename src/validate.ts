/**
 * Runtime validator for HTDC Doc documents.
 *
 * `validateDocument` takes untrusted JSON (typically the result of
 * `JSON.parse`) and reports every violation of HTDC Schema 1.0 it can find.
 * It never throws on malformed input: every problem is returned as a
 * `ValidationIssue` with a stable code and a JSON Pointer path.
 *
 * The codes in the specification are used wherever one is defined. A few
 * obligations have no documented code yet; those are reported with the
 * validator-level codes `INVALID_ID`, `DUPLICATE_ID`, `INVALID_FIELD`, and
 * the informational warning `NEWER_MINOR_VERSION`.
 */

export type ValidationSeverity = "error" | "warning";

/** One violation (or advisory) found in a document. */
export interface ValidationIssue {
    /** Stable machine-readable code, e.g. `"MISSING_TITLE"`. */
    code: string;
    severity: ValidationSeverity;
    /** JSON Pointer to the offending value; `""` is the document itself. */
    path: string;
    /** Human-readable explanation. */
    message: string;
}

export interface ValidationResult {
    /** True when the document produced no `error` issues. */
    valid: boolean;
    issues: ValidationIssue[];
}

export interface ValidationOptions {
    /** Highest schema major the validator accepts. Default `1`. */
    supportedMajor?: number;
    /** Highest minor of `supportedMajor` the validator knows. Default `0`. */
    supportedMinor?: number;
}

const FLOW_BLOCK_TYPES: ReadonlySet<string> = new Set([
    "section",
    "abstract",
    "blockquote",
    "figure",
    "heading1",
    "heading2",
    "heading3",
    "heading4",
    "tableOfContents",
    "paragraph",
    "codeBlock",
    "footnote",
    "list",
    "table",
    "bibliography",
    "image",
    "lineBreak",
    "thematicBreak",
    "extension",
]);

const ROW_GROUP_TYPES: ReadonlySet<string> = new Set([
    "tableHead",
    "tableBody",
    "tableFoot",
]);

const CELL_TYPES: ReadonlySet<string> = new Set([
    "tableHeaderCell",
    "tableDataCell",
]);

const BLOCK_TYPES: ReadonlySet<string> = new Set([
    ...FLOW_BLOCK_TYPES,
    "listItem",
    ...ROW_GROUP_TYPES,
    "tableRow",
    ...CELL_TYPES,
    "bibliographyEntry",
]);

const INLINE_TYPES: ReadonlySet<string> = new Set([
    "text",
    "lineBreak",
    "ref",
    "citation",
    "footnoteRef",
]);

/** Block types that a `ref` may target in version 1.0. */
const REFERENCEABLE_TYPES: ReadonlySet<string> = new Set([
    "section",
    "heading1",
    "heading2",
    "heading3",
    "heading4",
    "figure",
    "table",
]);

const REF_FORMATS: ReadonlySet<string> = new Set([
    "label",
    "number",
    "title",
]);

const CITATION_FORMATS: ReadonlySet<string> = new Set([
    "numeric",
    "author-year",
    "key",
]);

const LIST_TYPES: ReadonlySet<string> = new Set([
    "unordered",
    "ordered",
    "definition",
]);

const ORDERED_LIST_MARKERS: ReadonlySet<string> = new Set([
    "decimal",
    "decimal-parenthesis",
    "lower-alpha",
    "lower-alpha-parenthesis",
    "upper-alpha",
    "upper-alpha-parenthesis",
    "lower-roman",
    "lower-roman-parenthesis",
    "upper-roman",
    "upper-roman-parenthesis",
    "hierarchical-decimal",
]);

const CELL_SCOPES: ReadonlySet<string> = new Set([
    "row",
    "col",
    "rowgroup",
    "colgroup",
]);

const SECTION_BREAKS: ReadonlySet<string> = new Set([
    "continuous",
    "newPage",
    "oddPage",
    "evenPage",
]);

const PAGE_NUMBER_FORMATS: ReadonlySet<string> = new Set([
    "decimal",
    "lower-alpha",
    "upper-alpha",
    "lower-roman",
    "upper-roman",
]);

const MARK_TYPES: ReadonlySet<string> = new Set([
    "italic",
    "bold",
    "code",
    "link",
    "subscript",
    "superscript",
]);

/** BibTeX entry types accepted in version 1.0. */
const BIBTEX_ENTRY_TYPES: ReadonlySet<string> = new Set([
    "article",
    "book",
    "booklet",
    "conference",
    "inbook",
    "incollection",
    "inproceedings",
    "manual",
    "mastersthesis",
    "misc",
    "phdthesis",
    "proceedings",
    "techreport",
    "unpublished",
]);

const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
const SCHEMA_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const BCP47_PATTERN = /^[A-Za-z]{1,8}(?:-[A-Za-z0-9]{1,8})*$/;
const ISO_8601_PATTERN =
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const EXTENSION_NAME_PATTERN = /^[a-z0-9-]+$/;
const BIBLIOGRAPHY_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:+/-]*$/;
const BIBTEX_FIELD_PATTERN = /^[a-z][a-z0-9-]*$/;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInteger(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value);
}

function escapePointerToken(token: string): string {
    return token.replace(/~/g, "~0").replace(/\//g, "~1");
}

/** Append one JSON Pointer token to a path. */
function at(path: string, token: string | number): string {
    return `${path}/${escapePointerToken(String(token))}`;
}

class Validator {
    private readonly issues: ValidationIssue[] = [];
    private readonly ids = new Map<string, { path: string; type: string }>();
    private readonly pendingRefs: Array<{ target: string; targetPath: string }> = [];
    private readonly pendingFootnoteRefs: Array<{ target: string; targetPath: string }> = [];
    private readonly pendingCitations: Array<{ key: string; keyPath: string }> = [];
    private readonly bibliographyKeys = new Map<string, string>();
    private readonly supportedMajor: number;
    private readonly supportedMinor: number;
    /** Minor of a valid, supported document version; `undefined` otherwise. */
    private documentMinor: number | undefined;

    constructor(options: ValidationOptions) {
        this.supportedMajor = options.supportedMajor ?? 1;
        this.supportedMinor = options.supportedMinor ?? 0;
    }

    private isNewerMinor(): boolean {
        return this.documentMinor !== undefined && this.documentMinor > this.supportedMinor;
    }

    run(input: unknown): ValidationResult {
        if (!isRecord(input)) {
            // A non-object cannot carry any of the required envelope fields.
            this.report("MISSING_SCHEMA_VERSION", "/schemaVersion", "A document must be a JSON object with `schemaVersion`, `meta`, and `root`.");
            this.report("MISSING_META", "/meta", "A document must be a JSON object with `schemaVersion`, `meta`, and `root`.");
            this.report("MISSING_ROOT", "/root", "A document must be a JSON object with `schemaVersion`, `meta`, and `root`.");
            return this.result();
        }

        this.validateSchemaVersion(input.schemaVersion);
        this.validateMeta(input.meta);
        this.validateRoot(input.root);
        this.validateReferences();
        this.validateFootnoteRefs();
        this.validateCitations();

        return this.result();
    }

    private result(): ValidationResult {
        return {
            valid: !this.issues.some((issue) => issue.severity === "error"),
            issues: this.issues,
        };
    }

    private report(
        code: string,
        path: string,
        message: string,
        severity: ValidationSeverity = "error",
    ): void {
        this.issues.push({ code, severity, path, message });
    }

    private error(code: string, path: string, message: string): void {
        this.report(code, path, message, "error");
    }

    private warn(code: string, path: string, message: string): void {
        this.report(code, path, message, "warning");
    }

    private validateSchemaVersion(value: unknown): void {
        if (value === undefined) {
            this.error("MISSING_SCHEMA_VERSION", "/schemaVersion", "`schemaVersion` is required.");
            return;
        }
        if (typeof value !== "string" || !SCHEMA_VERSION_PATTERN.test(value)) {
            this.error("INVALID_SCHEMA_VERSION", "/schemaVersion", "`schemaVersion` must be a `MAJOR.MINOR` string with no leading zeros or patch component.");
            return;
        }

        const match = SCHEMA_VERSION_PATTERN.exec(value);
        const major = Number(match?.[1]);
        const minor = Number(match?.[2]);

        if (major !== this.supportedMajor) {
            this.error("UNSUPPORTED_MAJOR", "/schemaVersion", `Schema major ${major} is not supported; this validator supports major ${this.supportedMajor}.`);
            return;
        }

        this.documentMinor = minor;
        if (minor > this.supportedMinor) {
            this.warn("NEWER_MINOR_VERSION", "/schemaVersion", `Schema minor ${minor} is newer than the supported minor ${this.supportedMinor}; unknown fields are ignored.`);
        }
    }

    private validateMeta(meta: unknown): void {
        if (!isRecord(meta)) {
            this.error("MISSING_META", "/meta", "`meta` is required and must be an object.");
            return;
        }

        const title = meta.title;
        if (title === undefined || title === null || typeof title !== "string") {
            this.error("MISSING_TITLE", "/meta/title", "`meta.title` is required and must be a string.");
        } else if (title.trim() === "") {
            this.error("EMPTY_TITLE", "/meta/title", "`meta.title` must not be empty after normalization.");
        }

        this.validateOptionalString(meta, "subtitle");
        this.validateOptionalString(meta, "date");
        this.validateOptionalString(meta, "lang");
        this.validateOptionalString(meta, "filename");

        if (meta.authors !== undefined && (!Array.isArray(meta.authors) || meta.authors.some((author) => typeof author !== "string"))) {
            this.error("INVALID_META_FIELD", "/meta/authors", "`meta.authors` must be an array of strings.");
        }
        if (meta.keywords !== undefined && (!Array.isArray(meta.keywords) || meta.keywords.some((keyword) => typeof keyword !== "string"))) {
            this.error("INVALID_META_FIELD", "/meta/keywords", "`meta.keywords` must be an array of strings.");
        }
        if (typeof meta.date === "string" && !ISO_8601_PATTERN.test(meta.date)) {
            this.error("INVALID_META_FIELD", "/meta/date", "`meta.date` must be an ISO 8601 date or date-time.");
        }
        if (typeof meta.lang === "string" && !BCP47_PATTERN.test(meta.lang)) {
            this.error("INVALID_META_FIELD", "/meta/lang", "`meta.lang` must be a BCP 47 language tag.");
        }
    }

    private validateOptionalString(meta: Record<string, unknown>, field: string): void {
        const value = meta[field];
        if (value !== undefined && typeof value !== "string") {
            this.error("INVALID_META_FIELD", at("/meta", field), `\`meta.${field}\` must be a string.`);
        }
    }

    private validateRoot(root: unknown): void {
        if (!Array.isArray(root)) {
            this.error("MISSING_ROOT", "/root", "`root` is required and must be an array.");
            return;
        }
        if (root.length === 0) {
            this.warn("EMPTY_ROOT", "/root", "`root` is empty; the document has no content.");
            return;
        }

        root.forEach((node, index) => {
            this.validateFlowChild(node, at("/root", index), "INVALID_ROOT_NODE", "INVALID_ROOT_NODE");
        });
    }

    /**
     * Resolve pending references after the whole tree has been read, so a
     * reference may point forward.
     */
    private validateReferences(): void {
        for (const ref of this.pendingRefs) {
            const target = this.ids.get(ref.target);
            if (target === undefined) {
                this.error(
                    "INVALID_REF_TARGET",
                    ref.targetPath,
                    `Reference target \`${ref.target}\` does not exist in the document.`,
                );
            } else if (!REFERENCEABLE_TYPES.has(target.type)) {
                this.error(
                    "INVALID_REF_TARGET",
                    ref.targetPath,
                    `Reference target \`${ref.target}\` is a \`${target.type}\`; only sections, headings, figures, and tables are referenceable.`,
                );
            }
        }
    }

    /**
     * Resolve pending footnote references after the whole tree has been read,
     * so a reference may point forward.
     */
    private validateFootnoteRefs(): void {
        for (const ref of this.pendingFootnoteRefs) {
            const target = this.ids.get(ref.target);
            if (target === undefined) {
                this.error(
                    "INVALID_FOOTNOTE_REF_TARGET",
                    ref.targetPath,
                    `Footnote target \`${ref.target}\` does not exist in the document.`,
                );
            } else if (target.type !== "footnote") {
                this.error(
                    "INVALID_FOOTNOTE_REF_TARGET",
                    ref.targetPath,
                    `Footnote target \`${ref.target}\` is a \`${target.type}\`; only \`footnote\` nodes are footnote targets.`,
                );
            }
        }
    }

    /**
     * Resolve pending citations after the whole tree has been read, so a
     * citation may point forward.
     */
    private validateCitations(): void {
        for (const citation of this.pendingCitations) {
            if (!this.bibliographyKeys.has(citation.key)) {
                this.error(
                    "UNRESOLVED_CITATION",
                    citation.keyPath,
                    `Citation key \`${citation.key}\` does not resolve to a bibliography entry.`,
                );
            }
        }
    }

    /**
     * Validate a node that appears in a flow position (the document root or
     * the contents of a flow container).
     */
    private validateFlowChild(
        node: unknown,
        path: string,
        invalidNodeCode: string,
        inlineCode: string,
    ): void {
        if (!isRecord(node) || typeof node.type !== "string") {
            this.error(invalidNodeCode, path, "Expected a block node object with a string `type`.");
            return;
        }

        const type = node.type;
        if (INLINE_TYPES.has(type) && type !== "lineBreak") {
            this.error(inlineCode, path, `Inline node \`${type}\` cannot appear in a block position.`);
            return;
        }
        if (!BLOCK_TYPES.has(type)) {
            this.error("UNKNOWN_NODE_TYPE", path, `Unknown block node type \`${type}\`.`);
            return;
        }
        if (!FLOW_BLOCK_TYPES.has(type)) {
            this.error("INVALID_NODE_POSITION", path, `Restricted node \`${type}\` cannot appear in the flow.`);
            return;
        }

        this.validateBlock(node, path);
    }

    private validateBlock(node: Record<string, unknown>, path: string): void {
        const config = this.validateCommonBlock(node, path);
        const type = node.type as string;

        switch (type) {
            case "section":
                this.validateFlowContents(node.contents, at(path, "contents"));
                this.validatePagination(config, path);
                break;

            case "abstract":
                this.validateFlowContents(node.contents, at(path, "contents"));
                break;

            case "blockquote":
                this.validateFlowContents(node.contents, at(path, "contents"));
                if (config?.attribution !== undefined && typeof config.attribution !== "string") {
                    this.error("INVALID_CONFIG", at(at(path, "config"), "attribution"), "`config.attribution` must be a string.");
                }
                break;

            case "figure":
                this.validateFlowContents(node.contents, at(path, "contents"));
                this.validateOptionalInlineArray(node.caption, at(path, "caption"));
                this.validateLabelAndNumbered(config, path);
                break;

            case "heading1":
            case "heading2":
            case "heading3":
            case "heading4":
                this.validateInlineArray(node.contents, at(path, "contents"), true);
                if (config?.numbered !== undefined && typeof config.numbered !== "boolean") {
                    this.error("INVALID_CONFIG", at(at(path, "config"), "numbered"), "`config.numbered` must be a boolean.");
                }
                break;

            case "paragraph":
                this.validateInlineArray(node.contents, at(path, "contents"), false);
                break;

            case "tableOfContents":
                this.validateOptionalInlineArray(node.title, at(path, "title"));
                this.validateTableOfContents(config, path);
                break;

            case "codeBlock":
                this.validateCodeBlock(node, path, config);
                break;

            case "footnote":
                this.validateFootnote(node, path);
                break;

            case "list":
                this.validateList(node, path, config);
                break;

            case "table":
                this.validateTable(node, path, config);
                break;

            case "bibliography":
                this.validateBibliography(node, path);
                break;

            case "image":
                this.validateImage(node, path, config);
                break;

            case "lineBreak":
                this.validateBreakConfig(config, path);
                break;

            case "thematicBreak":
                break;

            case "extension":
                this.validateExtension(node, path);
                break;
        }
    }

    /**
     * Validate `section.config.pagination`. Absent fields are valid and
     * inherit from the preceding section at render time.
     */
    private validatePagination(
        config: Record<string, unknown> | undefined,
        path: string,
    ): void {
        const pagination = config?.pagination;
        if (pagination === undefined) {
            return;
        }

        const paginationPath = at(at(path, "config"), "pagination");
        if (!isRecord(pagination)) {
            this.error("INVALID_PAGINATION", paginationPath, "`config.pagination` must be an object.");
            return;
        }

        if (
            pagination.break !== undefined &&
            (typeof pagination.break !== "string" || !SECTION_BREAKS.has(pagination.break))
        ) {
            this.error(
                "INVALID_PAGINATION",
                at(paginationPath, "break"),
                "`config.pagination.break` must be `continuous`, `newPage`, `oddPage`, or `evenPage`.",
            );
        }

        const numbering = pagination.numbering;
        if (numbering === undefined) {
            return;
        }

        const numberingPath = at(paginationPath, "numbering");
        if (!isRecord(numbering)) {
            this.error("INVALID_PAGINATION", numberingPath, "`config.pagination.numbering` must be an object.");
            return;
        }

        if (
            numbering.format !== undefined &&
            (typeof numbering.format !== "string" || !PAGE_NUMBER_FORMATS.has(numbering.format))
        ) {
            this.error(
                "INVALID_PAGINATION",
                at(numberingPath, "format"),
                "`config.pagination.numbering.format` must be `decimal`, `lower-alpha`, `upper-alpha`, `lower-roman`, or `upper-roman`.",
            );
        }

        if (numbering.start !== undefined && !(isInteger(numbering.start) && numbering.start >= 1)) {
            this.error(
                "INVALID_PAGINATION",
                at(numberingPath, "start"),
                "`config.pagination.numbering.start` must be an integer greater than or equal to 1.",
            );
        }

        if (numbering.include !== undefined && typeof numbering.include !== "boolean") {
            this.error(
                "INVALID_PAGINATION",
                at(numberingPath, "include"),
                "`config.pagination.numbering.include` must be a boolean.",
            );
        }
    }

    private validateCommonBlock(
        node: Record<string, unknown>,
        path: string,
    ): Record<string, unknown> | undefined {
        if (node.id !== undefined) {
            if (typeof node.id !== "string" || !ID_PATTERN.test(node.id)) {
                this.error("INVALID_ID", at(path, "id"), "`id` must match `[A-Za-z][A-Za-z0-9_-]*`.");
            } else {
                const first = this.ids.get(node.id);
                if (first !== undefined) {
                    this.error("DUPLICATE_ID", at(path, "id"), `Duplicate id \`${node.id}\`; first declared at \`${first.path}\`.`);
                } else {
                    this.ids.set(node.id, { path: at(path, "id"), type: node.type as string });
                }
            }
        }

        if (node.config === undefined) {
            return undefined;
        }
        if (!isRecord(node.config)) {
            this.error("INVALID_CONFIG", at(path, "config"), "`config` must be an object.");
            return undefined;
        }
        if (node.config.screenOnly !== undefined && typeof node.config.screenOnly !== "boolean") {
            this.error("INVALID_CONFIG", at(at(path, "config"), "screenOnly"), "`config.screenOnly` must be a boolean.");
        }
        return node.config;
    }

    private validateFlowContents(contents: unknown, path: string): void {
        if (!Array.isArray(contents)) {
            this.error("MISSING_CONTENTS", path, "`contents` is required and must be an array.");
            return;
        }
        if (contents.length === 0) {
            this.error("EMPTY_CONTAINER", path, "`contents` must contain at least one block node.");
            return;
        }
        contents.forEach((child, index) => {
            this.validateFlowChild(child, at(path, index), "UNKNOWN_NODE_TYPE", "INVALID_NODE_POSITION");
        });
    }

    private validateOptionalInlineArray(value: unknown, path: string): void {
        if (value === undefined) {
            return;
        }
        if (!Array.isArray(value)) {
            this.error("INVALID_FIELD", path, "Expected an array of inline nodes.");
            return;
        }
        value.forEach((child, index) => this.validateInline(child, at(path, index)));
    }

    private validateInlineArray(value: unknown, path: string, nonEmpty: boolean): void {
        if (!Array.isArray(value)) {
            this.error("MISSING_CONTENTS", path, "`contents` is required and must be an array.");
            return;
        }
        if (nonEmpty && value.length === 0) {
            this.error("MISSING_CONTENTS", path, "`contents` must contain at least one inline node.");
            return;
        }
        value.forEach((child, index) => this.validateInline(child, at(path, index)));
    }

    /**
     * Validate contents that may hold an optional leading run of inline nodes
     * followed by flow block nodes. Inline nodes after a flow block are
     * invalid. Used by `listItem` and table cells.
     */
    private validateMixedFlowContents(
        value: unknown,
        path: string,
        contentCode: string,
    ): { hasText: boolean; hasRef: boolean; hasBlock: boolean; text: string } {
        const result = { hasText: false, hasRef: false, hasBlock: false, text: "" };
        if (!Array.isArray(value)) {
            this.error("MISSING_CONTENTS", path, "`contents` is required and must be an array.");
            return result;
        }

        let seenBlock = false;
        value.forEach((child, index) => {
            const childPath = at(path, index);
            if (!isRecord(child) || typeof child.type !== "string") {
                this.error(contentCode, childPath, "Expected an inline node or a flow block node.");
                return;
            }

            const type = child.type;
            if (INLINE_TYPES.has(type) && !(type === "lineBreak" && seenBlock)) {
                if (seenBlock) {
                    this.error(contentCode, childPath, "Inline content must precede block content.");
                    return;
                }
                if (type === "text") {
                    result.hasText = true;
                    if (typeof child.value === "string") {
                        result.text += child.value;
                    }
                } else if (type === "ref" || type === "citation" || type === "footnoteRef") {
                    // A reference, citation, or footnote marker always resolves to text at render time.
                    result.hasRef = true;
                }
                this.validateInline(child, childPath);
                return;
            }

            if (FLOW_BLOCK_TYPES.has(type)) {
                seenBlock = true;
                result.hasBlock = true;
                this.validateBlock(child, childPath);
                return;
            }

            if (BLOCK_TYPES.has(type)) {
                this.error(contentCode, childPath, `Restricted node \`${type}\` cannot appear in this position.`);
                return;
            }

            this.error("UNKNOWN_INLINE_TYPE", childPath, `Unknown inline node type \`${type}\`.`);
        });

        return result;
    }

    private validateInline(node: unknown, path: string): void {
        if (!isRecord(node) || typeof node.type !== "string") {
            this.error("INVALID_INLINE_CONTENT", path, "Expected an inline node object with a string `type`.");
            return;
        }

        const type = node.type;
        if (type === "lineBreak") {
            this.validateInlineLineBreak(node, path);
            return;
        }
        if (BLOCK_TYPES.has(type)) {
            this.error("INVALID_INLINE_CONTENT", path, `Block node \`${type}\` cannot appear in an inline position.`);
            return;
        }
        if (type === "text") {
            if (typeof node.value !== "string") {
                this.error("MISSING_TEXT_VALUE", at(path, "value"), "A `text` node requires a string `value`.");
            }
            this.validateMarks(node, path);
            return;
        }
        if (type === "ref") {
            this.validateRef(node, path);
            return;
        }
        if (type === "footnoteRef") {
            this.validateFootnoteRef(node, path);
            return;
        }
        if (type === "citation") {
            this.validateCitation(node, path);
            return;
        }

        this.error("UNKNOWN_INLINE_TYPE", path, `Unknown inline node type \`${type}\`.`);
    }

    /** Validate an inline `lineBreak` node. */
    private validateInlineLineBreak(node: Record<string, unknown>, path: string): void {
        const config = node.config;
        if (config === undefined) {
            return;
        }
        if (!isRecord(config)) {
            this.error("INVALID_CONFIG", at(path, "config"), "`config` must be an object.");
            return;
        }
        this.validateBreakConfig(config, path);
    }

    /** Validate a `ref` node. Targets resolve after traversal. */
    private validateRef(node: Record<string, unknown>, path: string): void {
        const target = node.target;
        const targetPath = at(path, "target");
        if (typeof target !== "string") {
            this.error("INVALID_REF_TARGET", targetPath, "A `ref` requires a string `target` ID.");
        } else if (!ID_PATTERN.test(target)) {
            this.error("INVALID_REF_TARGET", targetPath, "`target` must match `[A-Za-z][A-Za-z0-9_-]*`.");
        } else {
            this.pendingRefs.push({ target, targetPath });
        }

        if (node.format !== undefined && (typeof node.format !== "string" || !REF_FORMATS.has(node.format))) {
            this.error("INVALID_REF_FORMAT", at(path, "format"), "`format` must be `label`, `number`, or `title`.");
        }

        this.validateMarks(node, path);
    }

    /** Validate a `footnoteRef` node. Targets resolve after traversal. */
    private validateFootnoteRef(node: Record<string, unknown>, path: string): void {
        const target = node.target;
        const targetPath = at(path, "target");
        if (typeof target !== "string") {
            this.error("INVALID_FOOTNOTE_REF_TARGET", targetPath, "A `footnoteRef` requires a string `target` ID.");
        } else if (!ID_PATTERN.test(target)) {
            this.error("INVALID_FOOTNOTE_REF_TARGET", targetPath, "`target` must match `[A-Za-z][A-Za-z0-9_-]*`.");
        } else {
            this.pendingFootnoteRefs.push({ target, targetPath });
        }

        this.validateMarks(node, path);
    }

    /** Validate a `citation` node. Keys resolve after traversal. */
    private validateCitation(node: Record<string, unknown>, path: string): void {
        const keys = node.keys;
        const keysPath = at(path, "keys");
        if (!Array.isArray(keys) || keys.length === 0) {
            this.error("INVALID_CITATION", keysPath, "A `citation` requires a non-empty `keys` array.");
        } else {
            keys.forEach((key, index) => {
                const keyPath = at(keysPath, index);
                if (typeof key !== "string" || !BIBLIOGRAPHY_KEY_PATTERN.test(key)) {
                    this.error("INVALID_CITATION", keyPath, "Each citation key must match `[A-Za-z0-9][A-Za-z0-9._:+/-]*`.");
                } else {
                    this.pendingCitations.push({ key, keyPath });
                }
            });
        }

        if (node.format !== undefined && (typeof node.format !== "string" || !CITATION_FORMATS.has(node.format))) {
            this.error("INVALID_CITATION_FORMAT", at(path, "format"), "`format` must be `numeric`, `author-year`, or `key`.");
        }

        this.validateMarks(node, path);
    }

    private validateMarks(node: Record<string, unknown>, path: string): void {
        const marks = node.marks;
        if (marks === undefined) {
            return;
        }
        if (!Array.isArray(marks)) {
            this.error("INVALID_MARKS", at(path, "marks"), "`marks` must be an array of mark objects.");
            return;
        }
        const seen = new Set<string>();
        marks.forEach((mark, index) => {
            this.validateMark(mark, at(at(path, "marks"), index));
            if (isRecord(mark) && typeof mark.type === "string") {
                seen.add(mark.type);
            }
        });
        if (seen.has("subscript") && seen.has("superscript")) {
            this.error(
                "INVALID_MARKS",
                at(path, "marks"),
                "An inline node MUST NOT carry both `subscript` and `superscript`.",
            );
        }
    }

    private validateMark(mark: unknown, path: string): void {
        if (!isRecord(mark) || typeof mark.type !== "string") {
            this.error("INVALID_MARKS", path, "A mark must be an object with a string `type`.");
            return;
        }
        if (!MARK_TYPES.has(mark.type)) {
            // A mark added by a newer minor is ignorable when the document
            // declares that newer minor.
            if (!this.isNewerMinor()) {
                this.error("UNKNOWN_MARK_TYPE", at(path, "type"), `Unknown mark type \`${mark.type}\`.`);
            }
            return;
        }
        if (mark.type === "link") {
            if (mark.href === undefined) {
                this.error("MISSING_LINK_HREF", path, "A `link` mark requires an `href`.");
            } else if (typeof mark.href !== "string" || mark.href.length === 0) {
                this.error("INVALID_LINK_HREF", at(path, "href"), "`href` must be a non-empty string.");
            }
        }
    }

    private validateLabelAndNumbered(config: Record<string, unknown> | undefined, path: string): void {
        if (config?.label !== undefined && typeof config.label !== "string") {
            this.error("INVALID_CONFIG", at(at(path, "config"), "label"), "`config.label` must be a string.");
        }
        if (config?.numbered !== undefined && typeof config.numbered !== "boolean") {
            this.error("INVALID_CONFIG", at(at(path, "config"), "numbered"), "`config.numbered` must be a boolean.");
        }
    }

    private validateTableOfContents(
        config: Record<string, unknown> | undefined,
        path: string,
    ): void {
        if (
            config?.depth !== undefined &&
            !(isInteger(config.depth) && config.depth >= 1 && config.depth <= 4)
        ) {
            this.error(
                "INVALID_TABLE_OF_CONTENTS",
                at(at(path, "config"), "depth"),
                "`config.depth` must be an integer from 1 to 4.",
            );
        }
    }

    private validateBreakConfig(
        config: Record<string, unknown> | undefined,
        path: string,
    ): void {
        if (config?.count !== undefined && !(isInteger(config.count) && config.count >= 1)) {
            this.error(
                "INVALID_CONFIG",
                at(at(path, "config"), "count"),
                "`config.count` must be an integer greater than or equal to 1.",
            );
        }
    }

    private validateList(
        node: Record<string, unknown>,
        path: string,
        config: Record<string, unknown> | undefined,
    ): void {
        const listType = node.listType;
        const ordered = listType === "ordered";
        const definition = listType === "definition";
        const contentsPath = at(path, "contents");
        const contents = node.contents;
        if (!Array.isArray(contents)) {
            this.error("MISSING_CONTENTS", contentsPath, "`contents` is required and must be an array.");
        } else if (contents.length === 0) {
            this.error("EMPTY_CONTAINER", contentsPath, "A `list` must contain at least one `listItem`.");
        } else {
            contents.forEach((child, index) => {
                const childPath = at(contentsPath, index);
                if (!isRecord(child) || typeof child.type !== "string") {
                    this.error("UNKNOWN_NODE_TYPE", childPath, "Expected a `listItem` node.");
                } else if (child.type === "listItem") {
                    this.validateListItem(child, childPath, definition);
                } else if (BLOCK_TYPES.has(child.type) || INLINE_TYPES.has(child.type)) {
                    this.error("INVALID_NODE_POSITION", childPath, "Only `listItem` nodes may appear in `list.contents`.");
                } else {
                    this.error("UNKNOWN_NODE_TYPE", childPath, `Unknown block node type \`${child.type}\`.`);
                }
            });
        }

        if (typeof listType !== "string" || !LIST_TYPES.has(listType)) {
            this.error("INVALID_LIST_TYPE", at(path, "listType"), "`listType` must be `unordered`, `ordered`, or `definition`.");
        }

        if (config?.start !== undefined && !(isInteger(config.start) && config.start >= 0)) {
            this.error("INVALID_LIST_START", at(at(path, "config"), "start"), "`config.start` must be an integer greater than or equal to 0.");
        }

        if (config?.marker !== undefined) {
            if (!ordered) {
                this.error("INVALID_LIST_MARKER", at(at(path, "config"), "marker"), "`config.marker` is only meaningful on an ordered list.");
            } else if (typeof config.marker !== "string" || !ORDERED_LIST_MARKERS.has(config.marker)) {
                this.error("INVALID_LIST_MARKER", at(at(path, "config"), "marker"), "`config.marker` is not one of the defined ordered-list markers.");
            }
        }
    }

    private validateFootnote(node: Record<string, unknown>, path: string): void {
        if (node.id === undefined) {
            this.error(
                "INVALID_FOOTNOTE",
                at(path, "id"),
                "A `footnote` requires an `id` so that a `footnoteRef` can target it.",
            );
        }

        this.validateFlowContents(node.contents, at(path, "contents"));

        if (Array.isArray(node.contents)) {
            node.contents.forEach((child, index) => {
                if (this.containsFootnote(child)) {
                    this.error(
                        "INVALID_FOOTNOTE",
                        at(at(path, "contents"), index),
                        "A `footnote` MUST NOT contain another `footnote`.",
                    );
                }
            });
        }
    }

    /** Whether a block subtree contains a `footnote` node. */
    private containsFootnote(value: unknown): boolean {
        if (Array.isArray(value)) {
            return value.some((child) => this.containsFootnote(child));
        }
        if (!isRecord(value)) {
            return false;
        }
        if (value.type === "footnote") {
            return true;
        }
        return Array.isArray(value.contents) && this.containsFootnote(value.contents);
    }

    private validateListItem(node: Record<string, unknown>, path: string, definition: boolean): void {
        this.validateCommonBlock(node, path);

        const contentsPath = at(path, "contents");
        if (!Array.isArray(node.contents)) {
            this.error("MISSING_CONTENTS", contentsPath, "`contents` is required and must be an array.");
            return;
        }
        const result = this.validateMixedFlowContents(node.contents, contentsPath, "INVALID_ITEM_CONTENT");
        const hasTerm = result.hasRef || (result.hasText && result.text.trim() !== "");

        if (definition) {
            if (!hasTerm && !result.hasBlock) {
                this.error(
                    "INVALID_ITEM_CONTENT",
                    contentsPath,
                    "A definition-list `listItem` must contain a term and a description.",
                );
            } else if (!hasTerm) {
                this.error(
                    "INVALID_ITEM_CONTENT",
                    contentsPath,
                    "A definition-list `listItem` must begin with a non-empty term.",
                );
            } else if (!result.hasBlock) {
                this.error(
                    "INVALID_ITEM_CONTENT",
                    contentsPath,
                    "A definition-list `listItem` must contain at least one description block.",
                );
            }
            return;
        }

        if (!hasTerm && !result.hasBlock) {
            this.error("INVALID_ITEM_CONTENT", contentsPath, "A `listItem` must contain non-whitespace text or flow block content.");
        }
    }

    private validateTable(
        node: Record<string, unknown>,
        path: string,
        config: Record<string, unknown> | undefined,
    ): void {
        const contentsPath = at(path, "contents");
        const contents = node.contents;
        if (!Array.isArray(contents)) {
            this.error("MISSING_CONTENTS", contentsPath, "`contents` is required and must be an array of row groups.");
        } else if (contents.length === 0) {
            this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A `table` must contain at least one `tableBody`.");
        } else {
            let headCount = 0;
            let bodyCount = 0;
            let footCount = 0;

            contents.forEach((child, index) => {
                const childPath = at(contentsPath, index);
                if (!isRecord(child) || typeof child.type !== "string" || !ROW_GROUP_TYPES.has(child.type)) {
                    this.error("INVALID_TABLE_STRUCTURE", childPath, "A `table` may contain only `tableHead`, `tableBody`, and `tableFoot` row groups.");
                    return;
                }

                const type = child.type;
                if (type === "tableHead") {
                    headCount += 1;
                    if (index !== 0) {
                        this.error("INVALID_TABLE_STRUCTURE", childPath, "`tableHead` must be the first row group.");
                    }
                } else if (type === "tableBody") {
                    bodyCount += 1;
                } else {
                    footCount += 1;
                    if (index !== contents.length - 1) {
                        this.error("INVALID_TABLE_STRUCTURE", childPath, "`tableFoot` must be the last row group.");
                    }
                }

                this.validateRowGroup(child, childPath);
            });

            if (bodyCount === 0) {
                this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A `table` must contain at least one `tableBody`.");
            }
            if (headCount > 1) {
                this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A `table` may contain at most one `tableHead`.");
            }
            if (footCount > 1) {
                this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A `table` may contain at most one `tableFoot`.");
            }
        }

        this.validateOptionalInlineArray(node.caption, at(path, "caption"));
        this.validateLabelAndNumbered(config, path);
    }

    private validateRowGroup(node: Record<string, unknown>, path: string): void {
        this.validateCommonBlock(node, path);

        const contentsPath = at(path, "contents");
        const contents = node.contents;
        if (!Array.isArray(contents) || contents.length === 0) {
            this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A row group must contain at least one `tableRow`.");
            return;
        }

        contents.forEach((row, index) => {
            const rowPath = at(contentsPath, index);
            if (!isRecord(row) || row.type !== "tableRow") {
                this.error("INVALID_TABLE_STRUCTURE", rowPath, "A row group may contain only `tableRow` nodes.");
                return;
            }
            this.validateTableRow(row, rowPath);
        });
    }

    private validateTableRow(node: Record<string, unknown>, path: string): void {
        this.validateCommonBlock(node, path);

        const contentsPath = at(path, "contents");
        const contents = node.contents;
        if (!Array.isArray(contents) || contents.length === 0) {
            this.error("INVALID_TABLE_STRUCTURE", contentsPath, "A `tableRow` must contain at least one cell.");
            return;
        }

        contents.forEach((cell, index) => {
            const cellPath = at(contentsPath, index);
            if (!isRecord(cell) || typeof cell.type !== "string" || !CELL_TYPES.has(cell.type)) {
                this.error("INVALID_TABLE_STRUCTURE", cellPath, "A `tableRow` may contain only `tableHeaderCell` and `tableDataCell` nodes.");
                return;
            }
            this.validateCell(cell, cellPath);
        });
    }

    private validateCell(node: Record<string, unknown>, path: string): void {
        const config = this.validateCommonBlock(node, path);
        this.validateMixedFlowContents(node.contents, at(path, "contents"), "INVALID_CELL_CONTENT");

        if (config?.scope !== undefined) {
            if (node.type !== "tableHeaderCell") {
                this.error("INVALID_CONFIG", at(at(path, "config"), "scope"), "`config.scope` is only meaningful on `tableHeaderCell`.");
            } else if (typeof config.scope !== "string" || !CELL_SCOPES.has(config.scope)) {
                this.error("INVALID_CONFIG", at(at(path, "config"), "scope"), "`config.scope` must be `row`, `col`, `rowgroup`, or `colgroup`.");
            }
        }

        for (const span of ["colspan", "rowspan"] as const) {
            const value = config?.[span];
            if (value !== undefined && !(isInteger(value) && value >= 1)) {
                this.error("INVALID_CELL_SPAN", at(at(path, "config"), span), `\`config.${span}\` must be an integer greater than or equal to 1.`);
            }
        }
    }

    private validateBibliography(node: Record<string, unknown>, path: string): void {
        const contentsPath = at(path, "contents");
        const contents = node.contents;
        if (!Array.isArray(contents)) {
            this.error("INVALID_BIBLIOGRAPHY", contentsPath, "A `bibliography` requires a `contents` array.");
            return;
        }
        if (contents.length === 0) {
            this.error("INVALID_BIBLIOGRAPHY", contentsPath, "A `bibliography` must contain at least one `bibliographyEntry`.");
            return;
        }
        contents.forEach((child, index) => {
            const childPath = at(contentsPath, index);
            if (!isRecord(child) || child.type !== "bibliographyEntry") {
                this.error("INVALID_BIBLIOGRAPHY", childPath, "A `bibliography` may contain only `bibliographyEntry` nodes.");
                return;
            }
            this.validateBibliographyEntry(child, childPath);
        });
    }

    /** Validate one bibliography entry. */
    private validateBibliographyEntry(node: Record<string, unknown>, path: string): void {
        this.validateCommonBlock(node, path);

        const key = node.key;
        const keyPath = at(path, "key");
        if (typeof key !== "string" || !BIBLIOGRAPHY_KEY_PATTERN.test(key)) {
            this.error("INVALID_BIBLIOGRAPHY", keyPath, "`key` must match `[A-Za-z0-9][A-Za-z0-9._:+/-]*`.");
        } else {
            const first = this.bibliographyKeys.get(key);
            if (first !== undefined) {
                this.error("DUPLICATE_BIBLIOGRAPHY_KEY", keyPath, `Duplicate bibliography key \`${key}\`; first declared at \`${first}\`.`);
            } else {
                this.bibliographyKeys.set(key, keyPath);
            }
        }

        if (typeof node.entryType !== "string" || !BIBTEX_ENTRY_TYPES.has(node.entryType)) {
            this.error("INVALID_BIBLIOGRAPHY", at(path, "entryType"), "`entryType` must be one of the defined BibTeX entry types.");
        }

        const fields = node.fields;
        const fieldsPath = at(path, "fields");
        if (!isRecord(fields)) {
            this.error("INVALID_BIBLIOGRAPHY", fieldsPath, "`fields` is required and must be an object.");
            return;
        }

        const fieldNames = Object.keys(fields);
        if (fieldNames.length === 0) {
            this.error("INVALID_BIBLIOGRAPHY", fieldsPath, "`fields` must contain at least one field.");
        }
        for (const name of fieldNames) {
            const fieldPath = at(fieldsPath, name);
            if (!BIBTEX_FIELD_PATTERN.test(name)) {
                this.error("INVALID_BIBLIOGRAPHY", fieldPath, "BibTeX field names must be lower-case and match `[a-z][a-z0-9-]*`.");
            }
            if (typeof fields[name] !== "string") {
                this.error("INVALID_BIBLIOGRAPHY", fieldPath, `Field \`${name}\` must have a string value.`);
            }
        }
    }

    private validateCodeBlock(
        node: Record<string, unknown>,
        path: string,
        config: Record<string, unknown> | undefined,
    ): void {
        if (typeof node.value !== "string") {
            this.error("INVALID_CODE_BLOCK", at(path, "value"), "A `codeBlock` requires a string `value`.");
        }
        if (config?.language !== undefined) {
            if (typeof config.language !== "string" || config.language.length === 0) {
                this.error("INVALID_CODE_BLOCK", at(at(path, "config"), "language"), "`config.language` must be a non-empty string.");
            }
        }
    }

    private validateImage(
        node: Record<string, unknown>,
        path: string,
        config: Record<string, unknown> | undefined,
    ): void {
        if (typeof node.src !== "string" || node.src.length === 0) {
            this.error("INVALID_IMAGE_SRC", at(path, "src"), "An `image` requires a non-empty string `src`.");
        }
        if (node.alt !== undefined && typeof node.alt !== "string") {
            this.error("INVALID_FIELD", at(path, "alt"), "`alt` must be a string.");
        }
        if (config?.width !== undefined) {
            const width = config.width;
            if (typeof width !== "number" || !(width > 0 && width <= 1)) {
                this.error("INVALID_IMAGE_WIDTH", at(at(path, "config"), "width"), "`config.width` must be a number greater than 0 and at most 1.");
            }
        }
    }

    private validateExtension(node: Record<string, unknown>, path: string): void {
        const namespace = node.namespace;
        const name = node.name;

        if (typeof namespace !== "string" || !EXTENSION_NAME_PATTERN.test(namespace)) {
            this.error("INVALID_EXT", at(path, "namespace"), "`namespace` must be a non-empty lowercase ASCII string matching `[a-z0-9-]+`.");
        }
        if (typeof name !== "string" || !EXTENSION_NAME_PATTERN.test(name)) {
            this.error("INVALID_EXT", at(path, "name"), "`name` must be a non-empty lowercase ASCII string matching `[a-z0-9-]+`.");
        }
    }
}

/** Validate an untrusted value against HTDC Schema 1.0. */
export function validateDocument(
    input: unknown,
    options: ValidationOptions = {},
): ValidationResult {
    return new Validator(options).run(input);
}
