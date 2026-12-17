# @htdc/schema

TypeScript types and a runtime validator for the stable [HTDC Schema](https://github.com/gethtdc/schema) 1.0 specification, published on December 16, 2026.

HTDC (*HyperText Document Composition*) Schema is a versioned JSON document model for composing documents that render consistently to print and web from a single source. This package provides the schema's TypeScript types and a validator for untrusted JSON input.

## Install

```sh
npm install @htdc/schema
```

## Exports

| Import | Contents |
|--------|----------|
| `@htdc/schema` | Types and validator, re-exported |
| `@htdc/schema/types` | TypeScript types for documents, nodes, marks, and metadata |
| `@htdc/schema/validate` | `validateDocument` and validation result types |

## Validate a document

```ts
import { validateDocument } from "@htdc/schema/validate";

const result = validateDocument(JSON.parse(input));

if (!result.valid) {
  for (const issue of result.issues) {
    console.error(`${issue.severity} ${issue.code} at ${issue.path || "/"}: ${issue.message}`);
  }
}
```

`validateDocument` never throws on malformed input. It returns a `ValidationResult` with a stable issue `code`, a `severity` (`"error"` or `"warning"`), a JSON Pointer `path`, and a human-readable `message`.

```ts
validateDocument(input, { supportedMajor: 1, supportedMinor: 0 });
```

## Types

```ts
import type { HTDCDoc } from "@htdc/schema/types";

const doc: HTDCDoc = {
  schemaVersion: "1.0",
  meta: { title: "A Short Note", lang: "en" },
  root: [
    {
      type: "paragraph",
      contents: [{ type: "text", value: "Hello, world." }],
    },
  ],
};
```

## Document model

An HTDC Doc is a JSON object with three top-level fields:

- `schemaVersion` — the schema version (`"1.0"`).
- `meta` — document metadata. `title` is required; `subtitle`, `authors`, `date`, `lang`, `keywords`, and `filename` are optional.
- `root` — an array of block nodes.

The schema covers structured blocks (sections, headings, paragraphs, lists, tables, figures, code blocks, footnotes, bibliography, table of contents), inline nodes (`text`, `lineBreak`, `ref`, `citation`, `footnoteRef`), and marks (`italic`, `bold`, `code`, `link`, `subscript`, `superscript`). Unknown fields are ignored so newer minor versions remain readable.

## Resources

- [Specification](https://github.com/gethtdc/schema/tree/main/spec)
- [Examples](https://github.com/gethtdc/schema/tree/main/examples)
- [Repository](https://github.com/gethtdc/schema)

## License

MIT
