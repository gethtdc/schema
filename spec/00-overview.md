# HTDC Schema Overview

**Status:** Stable
**Version:** 1.0
**Published:** December 16, 2026
**Normative:** Yes

---

This is the overview for the **HTDC Schema** specification, a versioned, JSON-serializable document model for composing documents that must render consistently to multiple output media, principally print (PDF) and web (HTML), from a single source.

HTDC Schema is the contract between document *producers* (markup parsers, editors, CMS exporters, programmatic builders, LLM output adapters) and document *consumers* (renderers, validators, linters, converters).

## 1. Introduction

### 1.1 What HTDC is

HTDC (_HyperText Document Composition_) is an ecosystem of specifications and tools. HTDC Schema is its contract: a producer emits a document that conforms to this specification, and a consumer—a renderer, validator, converter, or analyzer—interprets it. No component is privileged: the schema is the product, and every other component depends on it and on nothing else in the ecosystem.

An HTDC Doc is the metadata-plus-AST document described by this specification. How a document is authored—a markup language, an editor, a CMS export, or a programmatic builder—is outside the schema and belongs to the producer. The schema defines only the representation that producers and consumers agree on.

Page behavior is part of that representation. A section may carry pagination intent: how its pages begin and how they are numbered. The schema stores the intent, and the renderer resolves the numbers.

### 1.2 Quickstart

```json
{
    "schemaVersion": "1.0",
    "meta": {
        "filename": "my_paper",
        "title": "My Paper",
        "subtitle": "Made with HTDC",
        "authors": ["sadgabi20"],
        "date": "2026-11-23T00:00:00Z",
        "lang": "en",
        "keywords": ["document", "htdc"]
    },
    "root": [{
        "id": "section1",
        "type": "section",
        "contents": [
            {
                "id": "chapter1",
                "type": "heading1",
                "contents": [{"type": "text", "value": "Chapter 1" }],
                "config": {
                    "numbered": true
                }
            },
            {
                "type": "paragraph",
                "contents": [
                    { "type": "text", "value": "This is the first paragraph of Chapter 1." },
                    { "type": "text", "value": "This part of the paragraph is in italics.", "marks": [{ "type": "italic" }] }
                ]
            },
            {
                "type": "list",
                "listType": "ordered",
                "config": { "marker": "decimal" },
                "contents": [
                    {
                        "type": "listItem",
                        "contents": [{ "type": "text", "value": "First step" }]
                    },
                    {
                        "type": "listItem",
                        "contents": [{ "type": "text", "value": "Second step" }]
                    }
                ]
            }
        ]
    }]
}
```

> `numbered: true` means the heading participates in numbering; the actual numbers are computed at render time

Every document carries a required `schemaVersion` in `MAJOR.MINOR` form; consumers reject unknown majors and accept unknown minors of known majors, ignoring unrecognized fields.

### 1.3 Design goals

- **One source, consistent output.** The same HTDC Doc renders consistently to PDF and HTML; structure, not the renderer, is the source of truth.
- **Semantic, not visual.** No fonts, colors, sizes, or page geometry in the document; styling is a render-time profile. Page breaks and page numbering are section intent, not styling.
- **Resolve at render, never at author.** Numbering, cross-reference text, TOC entries, and citation strings are computed by consumers, never stored.
- **No escape hatches.** No `rawHtml` or opaque strings; extensions are namespaced and ignorable.

## 2. Features

HTDC Schema is a standard for the structure of hypertext documents with metadata, inspired by HTML's element model and by the structure of academic papers. This specification defines the following categories:

| Category    | What it is                | Elements                                           | Specified in   |
|-------------|---------------------------|----------------------------------------------------|----------------|
| Envelope    | Top-level document fields | `schemaVersion`, `meta`, `root`                    | `01-envelope`  |
| Meta        | Document metadata         | `title`, `subtitle`, `authors`, `date`, `lang`, `keywords`, `filename` | `01-envelope`  |
| Block node  | Structural content        | `section`, `abstract`, `blockquote`, `figure`, `heading1`–`heading4`, `tableOfContents`, `paragraph`, `codeBlock`, `footnote`, `list`, `listItem`, `table`, `tableHead`, `tableBody`, `tableFoot`, `tableRow`, `tableHeaderCell`, `tableDataCell`, `bibliography`, `bibliographyEntry`, `image`, `lineBreak`, `thematicBreak`, `extension` | `02-blocks` |
| Pagination  | Section page breaks and page numbering | `section.config.pagination`                    | `02-blocks`    |
| Bibliography | BibTeX-based reference entries | `bibliography`, `bibliographyEntry`               | `02-blocks`    |
| Inline node | Content within blocks     | `text`, `lineBreak`, `ref`, `citation`, `footnoteRef` | `03-inlines`   |
| Reference   | Inline cross-reference to a document node | `ref`                              | `05-references` |
| Citation    | Inline citation of bibliography entries | `citation`                            | `03-inlines`   |
| Footnote    | Numbered note attached to inline text | `footnote`, `footnoteRef`             | `02-blocks`, `03-inlines` |
| Mark        | Inline annotation         | `italic`, `bold`, `code`, `link`, `subscript`, `superscript` | `04-marks` |

## 3. Terminology

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY**, and **OPTIONAL** are to be interpreted as described in RFC 2119.

**HTDC Doc** — A JSON object conforming to the envelope described in `01-envelope.md`, containing `schemaVersion`, `meta`, and `root`.

**AST** — The tree of nodes rooted at the document's `root` array. Used interchangeably with "document tree."

**Node** — A JSON object within the AST with a required `type` field. Nodes are either **block** nodes (which participate in flow and may contain other blocks or inlines) or **inline** nodes (which occur within a block's inline content).

**Mark** — A non-structural annotation on inline content (bold, italic, link, etc.), expressed as an element of an inline node's `marks` array. Marks do not nest structurally; they are a flat set per inline node.

**ID** — A string identifier attached to a node, used as a target for references. IDs are document-scoped and MUST be unique within a document.

**Reference** — An inline `ref` node that points to a referenceable block node by ID, deferring text resolution to render time. Links are marks, not references.

**Bibliography** — A `bibliography` block containing `bibliographyEntry` nodes. Entries follow BibTeX entry-type and field names but store plain Unicode text, not BibTeX or LaTeX source.

**Citation** — An inline `citation` node that points to one or more bibliography entries by key and defers citation text to render time.

**Table of contents** — A `tableOfContents` block that reserves a position for entries computed at render time from the document's headings. Entries, numbers, and page references are never stored.

**Producer** — Any process that emits an HTDC Doc.

**Consumer** — Any process that accepts an HTDC Doc and produces output or analysis.

**Renderer** — A consumer that produces a rendered output (HTML, PDF, DOCX, EPUB, etc.).

**Style profile** — A renderer-specific input, separate from the document, that supplies visual configuration: fonts, colors, spacing, page geometry, header and footer layout, and so on. Style profiles are explicitly *not* part of this specification.

**Normalization** — The deterministic transformation of a valid document into a canonical form, such that two semantically equivalent documents produce identical normalized ASTs.

**Conformance** — The property of a producer or consumer meeting the requirements of `09-conformance.md`.
