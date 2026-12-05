# 02 Block Nodes

**Status:** Draft
**Version:** 0.1
**Normative:** Yes

---

This document specifies the **block nodes** of the HTDC Schema. Block nodes are the structural elements of a document: sections, headings, paragraphs, lists, tables, figures, and so on. They occupy the flow of the document and may contain other block nodes or inline content.

Inline nodes (text, references, footnote markers) are specified in `03-inlines.md`. Marks (bold, italic, links) are specified in `04-marks.md`.

## 1. Common node shape

Every block node is a JSON object with the following fields:

| Field  | Type     | Required | Purpose                                               |
|--------|----------|----------|-------------------------------------------------------|
| `type` | `string` | **Yes**  | Discriminator; identifies the node type               |
| `id`   | `string` | No       | Unique identifier within the document, for references |

Depending on its type, a block node may also carry:

| Field      | Type     | Purpose                                                      |
|------------|----------|--------------------------------------------------------------|
| `contents` | `array`  | Child nodes (block nodes or inline nodes, depending on type) |
| `value`    | `string` | Verbatim string content (e.g. code)                          |
| `src`      | `string` | Resource reference (e.g. image path)                         |
| `alt`      | `string` | Alternative text for a resource                              |
| `caption`  | `array`  | Inline nodes for a caption                                   |
| `config`   | `object` | Node-specific author intent and options                      |

The rule for where fields go:

- **Content fields** (`contents`, `value`, `src`, `alt`, `caption`) carry
  the actual payload of the node. They are always top-level.
- **Structural fields** (`type`, `id`) describe identity. They are always
  top-level.
- **Config fields** (`config.*`) carry author intent and per-node options.
  They are always optional and always have documented defaults.

A node that carries no content (e.g. `thematicBreak`) has only `type` and
an optional `id`. A node that carries no options omits `config` entirely;
an empty `config` object is valid but SHOULD be omitted.

### 1.1 Flow nodes and restricted nodes

Block nodes fall into two categories:

**Flow nodes** may appear anywhere a block is legal: in `root`, in
`section.contents`, in `blockquote.contents`, in `listItem.contents`, in
`figure.contents`, and in `abstract.contents`. These are the nodes a
document is made of.

**Restricted nodes** may appear only in a specific position:
`listItem` only inside `list.contents`; `tableRow` only inside
`table.head`, `table.body`, or `table.foot`; `tableCell` only inside
`tableRow.contents`. A restricted node appearing anywhere else is invalid
(`INVALID_NODE_POSITION`).

### 1.2 Node IDs

Any block node MAY carry an `id`. IDs MUST be unique within a document.
IDs MUST match `[A-Za-z][A-Za-z0-9_-]*`. IDs are the targets of `ref`
nodes (see `05-references.md`).

An `id` is structural, not presentational. It is never rendered as text or
as an anchor unless a style profile explicitly requests it.

## 2. Container nodes

Container nodes hold other block nodes in their `contents`. Their
`contents` array MUST contain at least one block node; an empty container
is invalid (`EMPTY_CONTAINER`).

### 2.1 `section`

A grouping of blocks. Sections are what renderers use for page-level
decisions (starting a new page, running headers, numbering scopes) and
what `ref` nodes target when referring to "the section on X."

```json
{
  "type": "section",
  "id": "intro",
  "contents": [
    { "type": "h1", "contents": [{ "type": "text", "value": "Introduction" }] },
    { "type": "p", "contents": [{ "type": "text", "value": "…" }] }
  ]
}
```

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of flow block nodes, non-empty |

`section` has no config fields in version 0.1. A section's heading is simply its first child if that child is a heading; renderers MAY use that heading for numbering and page-break decisions, but the schema does not require it. A section without a leading heading is valid.

Sections may nest. Nesting depth is not limited by this specification, but producers SHOULD NOT nest sections more than six levels deep.

### 2.2 `abstract`

A document abstract. Renderers typically place it at the top of the first page, styled differently from body text, and do not number it.

```json
{
  "type": "abstract",
  "contents": [
    { "type": "p", "contents": [{ "type": "text", "value": "This paper…" }] }
  ]
}
```

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of flow block nodes, non-empty |

`abstract` has no `config` fields in version 0.1. An abstract MAY appear anywhere in the flow, but producers SHOULD place it immediately after the document's opening section. A document MAY contain more than one abstract (e.g. a bilingual paper), but renderers are not required to treat them differently.

### 2.3 `blockquote`

A quotation from another source.

```json
{
  "type": "blockquote",
  "contents": [
    { "type": "paragraph", "contents": [{ "type": "text", "value": "…" }] }
  ],
  "config": { "attribution": "Ada Lovelace" }
}
```

| Field                | Required | Notes                                |
|----------------------|----------|--------------------------------------|
| `contents`           | Yes      | Array of flow block nodes, non-empty |
| `config.attribution` | No       | String; the source of the quotation  |

`config.attribution` is a plain string, not inline content. Producers that need formatting or links in an attribution SHOULD use a following `paragraph` node instead. A blockquote without an attribution is valid.

### 2.4 `figure`

A figure: a block of content (typically a single `img`, but possibly a table, a code listing, or several of these) with a caption and an optional number.

```json
{
  "type": "figure",
  "id": "fig-arch",
  "contents": [
    { "type": "img", "src": "./arch.png", "alt": "System architecture" }
  ],
  "caption": [{ "type": "text", "value": "System architecture" }],
  "config": { "label": "Figure", "numbered": true }
}
```

| Field             | Required | Notes                                                   |
|-------------------|----------|---------------------------------------------------------|
| `contents`        | Yes      | Array of flow block nodes, non-empty                    |
| `caption`         | No       | Array of inline nodes                                   |
| `config.label`    | No       | String; default `"Figure"`. Used in numbering: "Figure 1" |
| `config.numbered` | No       | Boolean; default `true`                                   |

`caption` is inline content, so captions may contain bold, links, and
references. A figure without a caption is valid but SHOULD be avoided;
an uncaptioned figure cannot be referenced by number.

When `config.numbered` is true, the renderer assigns the figure a number
in document order, scoped to the enclosing section if the style profile
requests section-scoped numbering. The number is not stored in the AST.

### 2.5 `list`

An ordered or unordered list.

```json
{
  "type": "list",
  "config": { "ordered": true, "start": 1, "style": "decimal" },
  "contents": [
    { "type": "listItem", "contents": [
      { "type": "p", "contents": [{ "type": "text", "value": "First" }] }
    ]},
    { "type": "listItem", "contents": [
      { "type": "p", "contents": [{ "type": "text", "value": "Second" }] }
    ]}
  ]
}
```

| Field            | Required | Notes                                                     |
|------------------|----------|-----------------------------------------------------------|
| `contents`       | Yes      | Array of `listItem` nodes, non-empty                      |
| `config.ordered` | No       | Boolean; default `false` (unordered)                      |
| `config.start`   | No       | Integer ≥ 0; default `1`; ignored when ordered is `false` |
| `config.style`   | No       | String; list marker style (see below)                     |

Valid values for `config.style`:

- For unordered lists: `"disc"` (default), `"circle"`, `"square"`.
- For ordered lists: `"decimal"` (default), `"lower-alpha"`,
`"upper-alpha"`, `"lower-roman"`, `"upper-roman"`.

A `style` value that does not match the list's ordered setting is invalid (`INVALID_LIST_STYLE`).

Lists may nest. A `listItem` may contain a nested list in its
contents.

### 2.6 `listItem`

A single item in a `list`. Restricted: may appear only inside
`list.contents`.
