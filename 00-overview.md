# 00 — Overview

**Status:** Draft
**Version:** 0.1
**Normative:** Yes

---

## 1. Purpose

This document specifies **HTDC Standard**, a versioned, JSON-serializable
document model for composing documents that must render consistently to
multiple output media — principally print (PDF) and web (HTML) — from a
single source.

HTDC Standard is the contract between document *producers* (markup parsers,
editors, CMS exporters, programmatic builders, LLM output adapters) and
document *consumers* (renderers, validators, linters, converters).

It is not a markup language, not a file format, and not a renderer. It is
the intermediate representation they share.

---

## 2. Scope

### 2.1 In scope

- The structure of an HTDC document (the **document AST**).
- The meaning and required behavior of each node type.
- Validation rules and stable error codes.
- Normalization rules that guarantee a canonical AST for a given input.
- Versioning and migration semantics.
- The definition of **conformance** for producers and consumers.
- A normative conformance fixture set.

### 2.2 Out of scope

- **Syntax.** How documents are authored (markup, JSX, JSON, editor state)
  is not specified here. HTDC Lang is one producer; it is not privileged.
- **Styling.** Fonts, colors, sizes, spacing, page geometry, headers and
  footers, and CSS in any form are *not* part of the document model. They
  belong to **style profiles**, which are renderer inputs, not document
  content.
- **Layout.** Pagination, line breaking, float placement, and widow/orphan
  control are renderer concerns.
- **Resolved values.** Heading numbers, figure numbers, table of contents
  entries, cross-reference text, and citation strings are computed at
  render time from the document structure and the style profile. They are
  never stored in the document.
- **Rendering fidelity.** This specification does not require two renderers
  to produce byte-identical output. It requires them to interpret the same
  document consistently with respect to structure and meaning.

---

## 3. Design principles

The following principles are normative for the design of this specification
and for any future revision of it. A proposed change that violates a
principle is rejected regardless of convenience.

### 3.1 Semantic, not visual

The document model describes *what a document is*, never *how it looks*.
A node named `heading` with `level: 2` is permitted; a node carrying
`fontSize: "14pt"` is not. Visual information is expressed exclusively
through style profiles applied at render time.

### 3.2 Structure over presentation

Where a visual effect could be achieved either by structure or by a
presentation attribute, structure is required. A list is a `list` node,
not a sequence of paragraphs with bullet characters. A figure is a
`figure` node, not an image with a paragraph beneath it.

### 3.3 Resolve at render, never at author

Anything derivable from document structure — numbering, cross-reference
text, tables of contents, footnote markers — MUST be derived by the
consumer. Producers MUST NOT store derived values. This rule is what makes
"same document, different renderer, consistent semantics" achievable.

### 3.4 No escape hatches

There is no `rawHtml`, `rawMarkdown`, `rawLatex`, or equivalent node. If a
document requires a construct the model cannot express, the correct
response is to extend the model through the extension mechanism (§6) or to
revise this specification — not to embed a foreign format as an opaque
string. Opaque strings defeat validation, portability, and conformance.

The single exception is **verbatim content** (code blocks, math source),
which is explicitly modeled as verbatim and explicitly typed.

### 3.5 Portable by construction

Every node type in this specification MUST be renderable, at minimum, to
both paginated (print) and continuous (web) media by a conforming
renderer. A node that cannot be rendered to one of these media does not
belong in the core model. Extensions may be media-specific; core nodes
may not.

### 3.6 Small and frozen

The core node set is deliberately small. New core nodes are added only
when a construct cannot be expressed using existing nodes plus the
extension mechanism, and only in a minor or major version bump with a
documented migration. The bias is strongly toward *not* adding nodes.

### 3.7 Typed, discriminated, serializable

Every node is a JSON object with a required string field `type`
discriminating its kind. The AST is a tree of such objects. It contains no
cycles, no functions, no class instances, and no values that do not
survive `JSON.parse(JSON.stringify(x))` unchanged.

---

## 4. The pipeline

HTDC Standard occupies the middle of a three-stage pipeline:

```text
producer HTDC Standard consumer
┌──────────────┐    ┌───────────────┐    ┌──────────────┐
│ HTDC Lang    │    │               │    │ render-html  │
│ Markdown     │    │ document AST  │    │ render-pdf   │
│ editor JSON  ├───►│ (this spec)   ├───►│ render-docx  │
│ CMS export   │    │               │    │ render-epub  │
│ LLM output   │    │               │    │ ...          │
└──────────────┘    └───────────────┘    └──────────────┘
│ │ │
│ validator style profile
│ normalizer (renderer input)
│
conformance
fixtures
```


- A **producer** transforms some source into a document AST. It MUST
  produce a valid, normalized document (§7, §8).
- A **consumer** transforms a document AST into an output. It MUST accept
  any valid, normalized document and interpret it consistently with this
  specification.
- The **validator** and **normalizer** are part of this specification and
  SHOULD be available as a reference implementation for every language in
  which HTDC adoption is expected.

The pipeline is deliberately one-directional. There is no specified
inverse transform from output back to AST. Round-tripping is not a goal.

---

## 5. Terminology

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL
NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY**, and
**OPTIONAL** are to be interpreted as described in RFC 2119.

**Document** — A JSON object conforming to the envelope described in
`01-envelope.md`, containing `schemaVersion`, `meta`, and `root`.

**AST** — The tree of nodes rooted at the document's `root` array. Used
interchangeably with "document tree."

**Node** — A JSON object within the AST with a required `type` field. Nodes
are either **block** nodes (which participate in flow and may contain other
blocks or inlines) or **inline** nodes (which occur within a block's inline
content).

**Mark** — A non-structural annotation on inline text (bold, italic, link,
etc.), expressed as an element of a text node's `marks` array. Marks do not
nest structurally; they are a flat set per text node.

**ID** — A string identifier attached to a node, used as a target for
references. IDs are document-scoped and MUST be unique within a document.

**Reference** — A node or mark that points to a node by ID, deferring text
resolution to render time.

**Producer** — Any process that emits a document AST.

**Consumer** — Any process that accepts a document AST and produces output
or analysis.

**Renderer** — A consumer that produces a rendered output (HTML, PDF,
DOCX, EPUB, etc.).

**Style profile** — A renderer-specific input, separate from the document,
that supplies visual configuration: fonts, colors, spacing, page geometry,
numbering formats, and so on. Style profiles are explicitly *not* part of
this specification.

**Normalization** — The deterministic transformation of a valid document
into a canonical form, such that two semantically equivalent documents
produce identical normalized ASTs.

**Conformance** — The property of a producer or consumer meeting the
requirements of `09-conformance.md`.

---

## 6. Extensibility

The core model is extended only through a single, namespaced mechanism:

```json
{ "type": "ext", "namespace": "example", "name": "chart", "data": { } }
```

Rules:
- `namespace` MUST be a lowercase ASCII string matching `[a-z0-9-]+`.
- `name` MUST be a lowercase ASCII string matching `[a-z0-9-]+`.
- `data` is arbitrary JSON, opaque to this specification.
- Consumers that do not recognize an extension MUST NOT fail. They MUST
ignore the node and SHOULD emit a warning.
- Validators MUST accept well-formed `ext` nodes and SHOULD warn.
- Core node types are never namespaced and never use this mechanism.

Extensions are the pressure-release valve that keeps the core small. If a
construct is needed by a single project, it is an extension. If it is
needed by multiple independent projects and cannot be composed from
existing nodes, it is a candidate for a future core revision.

## 7. Versioning
The schema is versioned with `schemaVersion` on every document, using
`MAJOR.MINOR` (no patch component). The presence of a version string is
REQUIRED; an absent version is invalid, not "assume latest."

- **Major** bumps permit breaking changes: removing nodes, renaming
fields, changing field semantics. Every major bump MUST ship a
documented migration in 07-versioning.md.
- **Minor** bumps permit additive changes: new optional fields, new core
nodes, new error codes. A minor bump MUST NOT invalidate a document
valid under the previous minor of the same major.

Consumers MUST reject documents with an unsupported major version and MUST
accept documents with any supported minor version of a supported major.
Consumers SHOULD accept documents whose minor version is newer than the
one they were built against, provided the major matches, and MUST ignore
unknown fields rather than failing.

## 8. Validation and normalization
Every document is subject to two operations:

**Validation** — Determines whether a document conforms to this
specification. Validation is boolean plus a list of structured errors.
Each error carries a stable `code` (see `09-conformance.md`) and a JSON
Pointer path to the offending location. Error codes are part of the
public API and are versioned with the schema.

**Normalization** — Transforms a valid document into canonical form.
Normalization is deterministic and idempotent. Two documents that differ
only in ways this specification declares insignificant MUST normalize to
identical ASTs. Normalization rules are specified in `08-normalization.md`
and include at minimum: whitespace collapse in text, ID generation for
nodes that require but omit one, ordering of footnote definitions, and
removal of empty text nodes.

A consumer MUST behave identically on a document and its normalized form.
Conformance fixtures are always provided in normalized form; producers
are expected to normalize before publishing.

## 9. Relationship to other HTDC components
This specification is one component of the HTDC project. Its relationship
to the others is:

| Component           | Depends on Standard | Role                                           |
|---------------------|---------------------|------------------------------------------------|
| `@htdc/schema`      | —                   | Reference implementation of this specification |
| `@htdc/lang`        | Yes                 | A producer: markup → AST                       |
| `@htdc/render-html` | Yes                 | A consumer: AST → HTML                         |
| `@htdc/render-pdf`  | Yes                 | A consumer: AST → PDF                          |
| `@htdc/kit`         | Via the above       | Workflow, templates, CLI, integrations         |

The dependency rule is normative: **producers and consumers MUST depend on
this specification and MUST NOT depend on each other**. A renderer that
imports a parser, or a parser that imports a renderer, is non-conforming
regardless of output quality. This rule is what allows the ecosystem to
grow laterally — new producers and new consumers — without the core
changing.

## 10. Conformance summary
A producer is conforming if it emits documents that validate and are
normalized, and if it passes the producer conformance fixtures.

A consumer is conforming if it accepts every valid document in the
conformance fixture set, rejects none of them, produces output consistent
with the expected semantic output recorded in the fixtures, and does not
fail on `ext` nodes it does not recognize.

The precise definition, the fixture format, and the stable error code
registry are specified in `09-conformance.md`.

## 11. Document map
| File                  | Contents                           |
|-----------------------|------------------------------------|
| `00-overview.md`      | This document                      |
| `01-envelope.md`      | `schemaVersion`, `meta`, `root`    |
| `02-blocks.md`        | Block node types                   |
| `03-inlines.md`       | Inline node types                  |
| `04-marks.md`         | Inline marks                       |
| `05-references.md`    | IDs, references, numbering rules   |
| `06-extensions.md`    | Extension mechanism (detail)       |
| `07-versioning.md`    | Version policy and migrations      |
| `08-normalization.md` | Normalization rules                |
| `09-conformance.md`   | Conformance, fixtures, error codes |