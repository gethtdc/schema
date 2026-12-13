# HTDC Schema

The standard, versioned JSON schema for [HTDC](https://htdc.sadgabi20.dev/) documents — a document model designed to render consistently to print and web from a single source.

**Schema version:** 1.0 (draft) · **Package:** [`@htdc/schema`](https://www.npmjs.com/package/@htdc/schema) · **License:** MIT

## What is HTDC?

HTDC (*HyperText Document Composition*) is an ecosystem of specifications and tools. HTDC Schema is the contract between document producers (editors, markup parsers, CMS exporters, programmatic builders) and consumers (renderers, validators, converters, analyzers).

An **HTDC Doc** is a JSON object with metadata plus an abstract syntax tree. The schema defines only that representation: how a document is authored is a producer concern, and how it looks is a style-profile concern.

Design goals:

- **One source, consistent output.** The same document renders consistently to PDF, HTML, and other media because structure is the source of truth.
- **Semantic, not visual.** No fonts, colors, sizes, or page geometry in the document. Page breaks and page numbering are section intent, not styling.
- **Resolve at render, never at author.** Numbering, cross-reference text, table-of-contents entries, and citation strings are computed by consumers.
- **No escape hatches.** No `rawHtml` or opaque strings; extensions are namespaced and ignorable.

## Install

```sh
npm install @htdc/schema
```

The package exports two entry points:

| Import | Contents |
|--------|----------|
| `@htdc/schema/types` | TypeScript types for the document, nodes, marks, and metadata |
| `@htdc/schema/validate` | `validateDocument` and its result types |

## Usage

### Validate a document

```ts
import { validateDocument } from "@htdc/schema/validate";

const result = validateDocument(JSON.parse(input));

if (!result.valid) {
  for (const issue of result.issues) {
    console.error(`${issue.severity} ${issue.code} at ${issue.path || "/"}: ${issue.message}`);
  }
}
```

`validateDocument` accepts untrusted input, never throws on malformed JSON values, and reports every violation it can find as a `ValidationIssue` with a stable `code`, a `severity` of `"error"` or `"warning"`, a JSON Pointer `path`, and a human-readable `message`.

```ts
interface ValidationIssue {
  code: string;
  severity: "error" | "warning";
  path: string;
  message: string;
}

interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}
```

The default target is schema `1.0`. A validator built for a newer minor can raise its supported version:

```ts
validateDocument(input, { supportedMajor: 1, supportedMinor: 1 });
```

### Work with types

```ts
import type { HTDCDoc, HTDCBlockNode, HTDCMark } from "@htdc/schema/types";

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

const bold: HTDCMark = { type: "bold" };
```

## Document shape

Every document has exactly three top-level fields: `schemaVersion`, `meta`, and `root`.

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "title": "A Short Note",
    "lang": "en"
  },
  "root": [
    {
      "type": "paragraph",
      "contents": [
        { "type": "text", "value": "Hello, world." }
      ]
    }
  ]
}
```

`root` is an array of block nodes. `meta` requires only `title`; it also supports `subtitle`, `authors`, `date`, `lang`, `keywords`, and `filename`. Unknown fields are ignored, so future minor versions can add optional data without breaking existing consumers.

## What the schema covers

| Area | Highlights |
|------|------------|
| Structure | `section`, `abstract`, `blockquote`, `figure`, `heading1`–`heading4`, `paragraph`, `codeBlock`, `list`, `table` |
| Pagination | Section-level page breaks, counter restarts, decimal/Roman/alphabetic formats, included and excluded page numbers |
| References | Inline `ref` nodes resolved to label, number, or title at render time |
| Citations | BibTeX-based `bibliography` entries and inline `citation` nodes |
| Footnotes | `footnote` definitions plus inline `footnoteRef` markers, numbered by first reference |
| Lists | Ordered, unordered, nested, hierarchical numbering, and definition lists |
| Tables | HTML-style table head, body, and foot with rows, header/data cells, scope, colspan, and rowspan |
| Rich containers | List items and table cells accept leading inline text followed by flow blocks |
| Table of contents | Generated at render time from document headings, with an optional depth |
| Marks | `italic`, `bold`, `code`, `link`, `subscript`, and `superscript` |
| Extensions | Namespaced `extension` nodes and `config.screenOnly` |

## Specification

The normative specification lives in [`spec/`](spec):

| Document | Covers |
|----------|--------|
| [`00-overview.md`](spec/00-overview.md) | Goals, feature summary, terminology |
| [`01-envelope.md`](spec/01-envelope.md) | `schemaVersion`, `meta`, and `root` |
| [`02-blocks.md`](spec/02-blocks.md) | Block nodes, pagination, bibliography, footnotes, tables, TOC |
| [`03-inlines.md`](spec/03-inlines.md) | `text`, inline `lineBreak`, `ref`, `citation`, `footnoteRef` |
| [`04-marks.md`](spec/04-marks.md) | Inline marks and their combinations |
| [`05-references.md`](spec/05-references.md) | Reference targets and resolution |

A document declares the version it was produced against, for example `"1.0"`. Consumers accept a known major with a newer minor and ignore fields they do not understand; they reject an unknown major with `UNSUPPORTED_MAJOR`.

## Examples

The [`examples/`](examples) directory contains complete, valid HTDC Docs covering each feature — from a minimal note to bibliographies, pagination, footnotes, and generated tables of contents. See [`examples/README.md`](examples/README.md) for the full index.

## Development

Sources live in [`packages/schema`](packages/schema); the build emits CommonJS and declarations into `dist/`.

```sh
npm install
npm run build
```

## License

[MIT](LICENSE) © HTDC
