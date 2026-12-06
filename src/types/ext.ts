/** The namespaced extension node defined by `06-extensions.md`. */
export interface HTDCExtensionNode {
    type: "extension";
    /** Lowercase ASCII namespace matching `[a-z0-9-]+`. */
    namespace: string;
    /** Lowercase ASCII extension name matching `[a-z0-9-]+`. */
    name: string;
    /** Arbitrary JSON, opaque to this specification. */
    data?: unknown;
    id?: string;
    config?: {
        screenOnly?: boolean;
        [key: string]: any;
    };
}
