export interface HTDCMeta {
    /** Human-readable document title. Required and non-empty. */
    title: string;
    /** Optional secondary title, rendered beneath the title. */
    subtitle?: string;
    authors?: string[];
    /** ISO 8601 date or date-time. */
    date?: string;
    /** BCP 47 language tag for the document's primary language. */
    lang?: string;
    /** Keywords for indexing and metadata output. */
    keywords?: string[];
    /** Suggested output filename, without extension. */
    filename?: string;
    [key: string]: any;
}
