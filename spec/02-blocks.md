# 02 Block Nodes

**Status:** Draft
**Version:** 1.0
**Normative:** Yes

---

This document specifies the **block nodes** of the HTDC Schema. Block nodes are the structural elements of a document: sections, headings, paragraphs, lists, tables, figures, and images. They occupy the flow of the document and may contain other block nodes or inline content.

Inline text is specified in `03-inlines.md`. Marks (italic, bold, code, and links) are specified in `04-marks.md`.

Version 1.0 defines lists as `list` nodes carrying a required `listType`, with entries represented by `item` nodes. Ordered lists select a marker from the defined inventory; the marker's visual rendering is a consumer concern.

Version 1.0 defines tables with the HTML table structure: a `table` contains row groups, a row group contains rows, and a row contains header or data cells.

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
| `value`    | `string` | Verbatim string content                                      |
| `src`      | `string` | Resource reference (e.g. image path)                         |
| `alt`      | `string` | Alternative text for a resource                              |
| `caption`  | `array`  | Inline nodes for a caption                                   |
| `config`   | `object` | Node-specific author intent and options                      |

The rule for where fields go:

- **Content fields** (`contents`, `value`, `src`, `alt`, `caption`) carry the actual payload of the node. They are always top-level.
- **Structural fields** (`type`, `id`) describe identity. They are always top-level.
- **Config fields** (`config.*`) carry author intent and per-node options. They are always optional and always have documented defaults.

A node that carries no content (e.g. `thematicBreak`) has only `type` and an optional `id`. A node that carries no options omits `config` entirely; an empty `config` object is valid but SHOULD be omitted.

Every block node MAY carry the following generic config field:

| Field               | Type      | Default | Purpose                                                        |
|---------------------|-----------|---------|----------------------------------------------------------------|
| `config.screenOnly` | `boolean` | `false` | Present on screen but excluded from print by the style profile |

`config.screenOnly` is author intent, not a styling instruction. It states that the node belongs to a screen-only layer of the document; how that layer is rendered is a style-profile concern. A node with `screenOnly: true` is still part of the document AST and MUST NOT be dropped during normalization.

Unknown fields inside `config` MUST be ignored rather than rejected. This allows producers to carry directive options that a given consumer does not understand.

### 1.1 Flow nodes and restricted nodes

Block nodes fall into two categories:

**Flow nodes** may appear anywhere a block is legal: in `root`, in `section.contents`, in `blockquote.contents`, in `figure.contents`, and in `abstract.contents`. These are the nodes a document is made of.

**Restricted nodes** may appear only in a specific position:

- `item` only inside `list.contents`.
- `thead`, `tbody`, and `tfoot` only inside `table.contents`.
- `tr` only inside the contents of a row group (`thead`, `tbody`, or `tfoot`).
- `th` and `td` only inside `tr.contents`.
- A nested `list` inside an `item` is a flow node, but the `item` itself remains restricted.

A restricted node appearing anywhere else is invalid (`INVALID_NODE_POSITION`).

### 1.2 Node IDs

Any block node MAY carry an `id`. IDs MUST be unique within a document. IDs MUST match `[A-Za-z][A-Za-z0-9_-]*`. IDs are the targets of `ref` nodes (see `05-references.md`).

An `id` is structural, not presentational. It is never rendered as text or as an anchor unless a style profile explicitly requests it.

## 2. Container nodes

Container nodes hold other block nodes in their `contents`. Their `contents` array MUST contain at least one block node; an empty container is invalid (`EMPTY_CONTAINER`).

### 2.1 `section`

A grouping of blocks. Sections are what renderers use for page-level decisions (starting a new page, running headers, numbering scopes) and what `ref` nodes target when referring to "the section on X."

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

`section` has no config fields in version 1.0. A section's heading is simply its first child if that child is a heading; renderers MAY use that heading for numbering and page-break decisions, but the schema does not require it. A section without a leading heading is valid.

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

`abstract` has no `config` fields in version 1.0. An abstract MAY appear anywhere in the flow, but producers SHOULD place it immediately after the document's opening section. A document MAY contain more than one abstract (e.g. a bilingual paper), but renderers are not required to treat them differently.

### 2.3 `blockquote`

A quotation from another source.

```json
{
  "type": "blockquote",
  "contents": [
    { "type": "p", "contents": [{ "type": "text", "value": "…" }] }
  ],
  "config": { "attribution": "Ada Lovelace" }
}
```

| Field                | Required | Notes                                |
|----------------------|----------|--------------------------------------|
| `contents`           | Yes      | Array of flow block nodes, non-empty |
| `config.attribution` | No       | String; the source of the quotation  |

`config.attribution` is a plain string, not inline content. Producers that need formatting or links in an attribution SHOULD use a following `p` node instead. A blockquote without an attribution is valid.

### 2.4 `figure`

A figure: a block of content (typically a single `img`, but possibly several blocks) with a caption and an optional number.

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

`caption` is inline content, so captions may contain bold, links, and references. A figure without a caption is valid but SHOULD be avoided; an uncaptioned figure cannot be referenced by number.

When `config.numbered` is true, the renderer assigns the figure a number in document order, scoped to the enclosing section if the style profile requests section-scoped numbering. The number is not stored in the AST.

## 3. Headings

Headings are the structural markers that introduce sections of the body. HTDC Schema defines four heading levels, `h1` (highest) through `h4` (lowest). The document title and subtitle are metadata (`meta.title`, `meta.subtitle`), not heading nodes, and do not participate in this hierarchy.

```json
{
  "type": "h2",
  "id": "the-acronym",
  "contents": [{ "type": "text", "value": "The acronym" }],
  "config": { "enum": true }
}
```

| Field            | Required | Notes                                      |
|------------------|----------|--------------------------------------------|
| `contents`       | Yes      | Array of inline nodes, non-empty           |
| `config.enum`    | No       | Boolean; whether the heading is numbered   |
| `config.screenOnly` | No    | Boolean; see §1                            |

`h1`, `h2`, `h3`, and `h4` are the only heading types. `h5`, `h6`, and other heading-like types are not defined in version 1.0 and are invalid (`UNKNOWN_NODE_TYPE`).

### 3.1 Numbering

`config.enum` expresses author intent: when true, the heading participates in automatic numbering. The actual number (for example, `2.1`) is computed at render time from the heading hierarchy and the style profile; it is never stored in the AST.

The default is `true` for `h1`, `h2`, and `h3`, and `false` for `h4`, so a producer can omit `config` entirely for the common case. A style profile MAY ignore numbering or replace it with its own presentation.

Numbering is not text content. Producers MUST NOT store rendered heading numbers in `contents`.

### 3.2 Page-break behavior

The schema does not define page breaks. A style profile may require, for example, that a level 1 heading begin on a new page. Such rules belong to the style profile, not to the document model.

## 4. Paragraphs

`p` is a block of continuous text that develops a single idea or topic.

```json
{
  "type": "p",
  "contents": [
    { "type": "text", "value": "This is a paragraph. " },
    { "type": "text", "value": "This part is italic.", "marks": [{ "type": "italic" }] }
  ]
}
```

| Field      | Required | Notes                                      |
|------------|----------|--------------------------------------------|
| `contents` | Yes      | Array of inline nodes                      |

A paragraph whose `contents` array is empty is valid but SHOULD be omitted, because it contributes no content. Producers MUST NOT use empty paragraphs to create vertical space; spacing is a style-profile concern.

## 5. Lists

A list is an ordered, unordered, or definition list. A `list` node carries a `listType`, and its entries are `item` nodes.

```json
{
  "type": "list",
  "listType": "ol",
  "config": { "marker": "lower-alpha-parenthesis", "start": 1 },
  "contents": [
    {
      "type": "item",
      "contents": [
        { "type": "text", "value": "Case one" },
        {
          "type": "list",
          "listType": "ul",
          "contents": [
            { "type": "item", "contents": [{ "type": "text", "value": "Detail" }] }
          ]
        }
      ]
    }
  ]
}
```

### 5.1 `list`

| Field            | Required | Notes                                                     |
|------------------|----------|-----------------------------------------------------------|
| `contents`       | Yes      | Array of `item` nodes, non-empty                          |
| `listType`       | Yes      | `"ul"`, `"ol"`, or `"dl"`                                 |
| `config.start`   | No       | Integer ≥ 0; default `1`; only meaningful for `ol`        |
| `config.marker`  | No       | Ordered marker; default `"decimal"`; see §5.3             |
| `config.screenOnly` | No    | Boolean; see §1                                           |

`listType` is REQUIRED. A list without `listType`, or with a value outside the three defined values, is invalid (`INVALID_LIST_TYPE`).

- `"ul"` — unordered list. Items are introduced by bullets supplied by the style profile.
- `"ol"` — ordered list. Items are introduced by the marker selected by `config.marker`, or by the style profile when `config.marker` is absent.
- `"dl"` — definition list. Reserved for future revisions of the list model; a producer SHOULD NOT emit it until its item semantics are defined.

### 5.2 `item`

An `item` is a single entry in a `list`. It is restricted: it may appear only inside `list.contents`.

| Field      | Required | Notes                                                       |
|------------|----------|-------------------------------------------------------------|
| `contents` | Yes      | Inline nodes, followed by at most one nested `list`         |

An item consists of:

- Its text, expressed as one or more inline nodes, which MUST contain non-whitespace content; and
- Optionally, a single nested `list` placed after the text.

An item MUST NOT contain a `p`, `img`, heading, `figure`, or any other block node. Only a nested `list` is permitted as block content inside an item (`INVALID_ITEM_CONTENT`). An item MUST NOT contain more than one nested list.

The marker itself (bullet or ordered marker) is not part of the item's contents. It is generated by the renderer from the list type, the item's position, and the list's `config.marker`.

### 5.3 Ordered-list markers

`config.marker` selects the ordered marker for an `ol`. The following values are defined:

| Marker value                | Example        | Intent    |
|-----------------------------|----------------|-----------|
| `"decimal"`                 | `1.`           | Sequence  |
| `"decimal-parenthesis"`     | `1)`           | Sequence  |
| `"lower-alpha"`             | `a.`           | Cases     |
| `"lower-alpha-parenthesis"` | `a)`           | Options   |
| `"upper-alpha"`             | `A.`           | Cases     |
| `"upper-alpha-parenthesis"` | `A)`           | Options   |
| `"lower-roman"`             | `i.`           | Sequence  |
| `"lower-roman-parenthesis"` | `i)`           | Sequence  |
| `"upper-roman"`             | `I.`           | Sequence  |
| `"upper-roman-parenthesis"` | `I)`           | Sequence  |
| `"hierarchical-decimal"`    | `1.1.`, `1.1.1.` | Sequence |

The default is `"decimal"`. A `config.marker` value not in this table is invalid (`INVALID_LIST_MARKER`). Markers are only defined for `ol`; a producer MUST NOT set `config.marker` on `ul` or `dl`.

`config.marker` records the author's chosen marker. It does not record numbering state: counters are always resolved at render time.

`config.marker` is a per-list value, so the schema remains usable without a document-level marker palette. A style profile MAY impose cross-list consistency, for example by fixing one marker per intent across the document.

### 5.4 `config.start`

An ordered list starts its counter at `config.start` (default `1`) and increments by one per item. Each list restarts its counter independently; a nested list is a separate list. `hierarchical-decimal` renders a nested ordered item by prefixing its counter with the counters of its ordered ancestors.

### 5.5 Nesting and mixed lists

Lists may nest: an `item` may contain one nested `list`. Each nested list has its own `listType` and, when ordered, its own `config.marker`. Ordered and unordered lists may therefore be mixed at different depths.

The schema does not impose a maximum nesting depth. A style profile MAY impose one; producers targeting a profile MUST respect that profile's limit.

## 6. Tables

Tables follow the HTML table model: a `table` contains row groups, a row group contains rows, and a row contains cells. A cell is either a header cell (`th`) or a data cell (`td`). A table may carry an inline caption and may participate in numbering.

```json
{
  "type": "table",
  "id": "tbl-markers",
  "caption": [{ "type": "text", "value": "Ordered-list markers" }],
  "contents": [
    {
      "type": "thead",
      "contents": [
        {
          "type": "tr",
          "contents": [
            {
              "type": "th",
              "config": { "scope": "col" },
              "contents": [{ "type": "text", "value": "Marker" }]
            },
            {
              "type": "th",
              "config": { "scope": "col" },
              "contents": [{ "type": "text", "value": "Form" }]
            }
          ]
        }
      ]
    },
    {
      "type": "tbody",
      "contents": [
        {
          "type": "tr",
          "contents": [
            { "type": "td", "contents": [{ "type": "text", "value": "decimal" }] },
            { "type": "td", "contents": [{ "type": "text", "value": "1." }] }
          ]
        },
        {
          "type": "tr",
          "contents": [
            { "type": "td", "contents": [{ "type": "text", "value": "lower-alpha" }] },
            { "type": "td", "contents": [{ "type": "text", "value": "a." }] }
          ]
        }
      ]
    }
  ],
  "config": { "label": "Table", "numbered": true }
}
```

### 6.1 HTML correspondence

| HTML element or attribute | HTDC Schema |
|---------------------------|-------------|
| `<table>`                 | `table` |
| `<caption>`               | `table.caption` (inline content) |
| `<thead>`, `<tbody>`, `<tfoot>` | `thead`, `tbody`, `tfoot` |
| `<tr>`                    | `tr` |
| `<th>`                    | `th` |
| `<td>`                    | `td` |
| `<th scope="…">`          | `config.scope` on `th` |
| `colspan`, `rowspan`      | `config.colspan`, `config.rowspan` on `th` or `td` |

Column groups (`colgroup` and `col`) are not defined in version 1.0, because they exist mainly to carry presentational column widths; a style profile owns column presentation. Tables therefore describe structure and semantics, not layout.

### 6.2 `table`

| Field              | Required | Notes                                                   |
|--------------------|----------|---------------------------------------------------------|
| `contents`         | Yes      | Array of `thead`, `tbody`, and `tfoot` nodes             |
| `caption`          | No       | Array of inline nodes                                   |
| `config.label`     | No       | String; default `"Table"`. Used in numbering: "Table 1" |
| `config.numbered`  | No       | Boolean; default `true`                                 |
| `config.screenOnly` | No      | Boolean; see §1                                         |

`table.contents` MUST contain at least one `tbody` node. It MAY contain at most one `thead` and at most one `tfoot`; when present, `thead` MUST be the first row group and `tfoot` MUST be the last. A row group with an empty `contents` array makes the table invalid (`INVALID_TABLE_STRUCTURE`).

`table.caption` is inline content. It is rendered as the table's caption, not as a heading, and does not participate in the heading hierarchy.

As with figures, `config.label` supplies the word used in numbering ("Table 1") and `config.numbered` controls whether the table takes part in numbering. The number is assigned at render time and is never stored in the AST.

### 6.3 `thead`, `tbody`, `tfoot`

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of `tr` nodes, non-empty       |

`thead` holds header rows, `tbody` holds body rows, and `tfoot` holds footer rows. The distinction is semantic: a style profile decides how each group is presented and whether it repeats across pages. Row groups are restricted to `table.contents`.

### 6.4 `tr`

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of `th` or `td` nodes, non-empty |

A row MAY mix header and data cells. A header cell in a body row identifies the row, so a table with headers in its first column does not need a separate `thead`.

### 6.5 `th` and `td`

| Field               | Required | Notes                                                        |
|---------------------|----------|--------------------------------------------------------------|
| `contents`          | Yes      | Array of inline nodes; may be empty                          |
| `config.scope`      | No       | `th` only: `"row"`, `"col"`, `"rowgroup"`, or `"colgroup"`   |
| `config.colspan`    | No       | Integer ≥ 1; default `1`                                     |
| `config.rowspan`    | No       | Integer ≥ 1; default `1`                                     |
| `config.screenOnly` | No       | Boolean; see §1                                              |

`th` is a header cell and `td` is a data cell. The distinction is semantic, not visual; a style profile chooses whether header cells are bold, shaded, or otherwise distinguished.

`config.scope` is meaningful only on `th`, and declares whether the header applies to its row, its column, its row group, or its column group. A `config.scope` value outside the four defined values, or a `config.scope` on a `td`, is invalid (`INVALID_CONFIG`).

`config.colspan` and `config.rowspan` follow HTML semantics: they state how many columns or rows the cell occupies. Both default to `1`; any other non-integer or a value below `1` is invalid (`INVALID_CELL_SPAN`). The schema does not require a rectangular grid; a table whose rows do not describe a consistent grid is still structurally valid, and a validator MAY report it as a warning.

`th` and `td` contain inline nodes only in version 1.0. A future revision may allow flow content inside cells; until then, a producer that needs multiple paragraphs in a cell MUST use a single inline run or restructure the document.

## 7. Images

### 7.1 `img`

An image interspersed in the flow.

```json
{
  "type": "img",
  "src": "./photo.png",
  "alt": "A destroyer at sea",
  "config": { "width": 0.5 }
}
```

| Field            | Required | Notes                                                        |
|------------------|----------|--------------------------------------------------------------|
| `src`            | Yes      | Non-empty string; resource reference                         |
| `alt`            | No       | Alternative text                                             |
| `config.width`   | No       | Number greater than 0 and at most 1; fraction of the text column |
| `config.screenOnly` | No    | Boolean; see §1                                             |

`src` is a resource reference, not a document ID. Consumers resolve it according to their environment. An empty or missing `src` is invalid (`INVALID_IMAGE_SRC`). A `config.width` outside `(0, 1]` is invalid (`INVALID_IMAGE_WIDTH`); when absent, the style profile chooses the default width.

An `img` is a flow node and MAY appear anywhere a block is legal. To give an image a caption or a figure number, wrap it in a `figure` (§2.4).

### 7.2 Images inside figures

When an `img` is the content of a `figure`, the figure owns the caption and number. The image node itself remains caption-free and only carries `src`, `alt`, and its config.

## 8. Line breaks and thematic breaks

### 8.1 `br`

An explicit line break in the flow.

| Field           | Required | Notes                                      |
|-----------------|----------|--------------------------------------------|
| `config.count`  | No       | Integer ≥ 1; default `1`                   |

A `br` with `config.count: 2` represents two consecutive line breaks. Producers SHOULD use paragraph boundaries instead of runs of `br` nodes to express separation between prose blocks; `br` is for breaks that are part of the content.

### 8.2 `thematicBreak`

A thematic break between blocks.

```json
{ "type": "thematicBreak" }
```

`thematicBreak` has no content and no config fields in version 1.0. Its visual form is chosen by the style profile.

## 9. Extensions

The namespaced extension node defined in `06-extensions.md` is a flow node and MAY appear anywhere a block is legal:

```json
{ "type": "ext", "namespace": "example", "name": "chart", "data": {} }
```

Consumers that do not recognize an extension MUST ignore it and MUST NOT fail validation because of it. A malformed `ext` node is invalid (`INVALID_EXT`).

## 10. Validation and error codes

The following error codes are produced during block validation. They are part of the public API of this specification and MUST NOT change without a major version bump. Each error carries a JSON Pointer in `path` identifying the offending location.

| Code                     | Condition                                                   |
|--------------------------|-------------------------------------------------------------|
| `UNKNOWN_NODE_TYPE`      | A block node's `type` is not defined by this specification  |
| `MISSING_CONTENTS`       | A node requires `contents` but it is absent or not an array |
| `EMPTY_CONTAINER`        | A container's `contents` array is empty                     |
| `INVALID_NODE_POSITION`  | A restricted node appears outside its permitted parent      |
| `INVALID_LIST_TYPE`      | `listType` is missing or not `ul`, `ol`, or `dl`            |
| `INVALID_LIST_MARKER`    | `config.marker` is unknown or used on a non-ordered list    |
| `INVALID_LIST_START`     | `config.start` is not an integer ≥ 0                        |
| `INVALID_ITEM_CONTENT`   | An `item` contains disallowed block content                 |
| `INVALID_TABLE_STRUCTURE` | A table, row group, or row has an invalid shape or order   |
| `INVALID_CELL_SPAN`      | `config.colspan` or `config.rowspan` is not an integer ≥ 1  |
| `INVALID_IMAGE_SRC`      | An `img` has a missing or empty `src`                       |
| `INVALID_IMAGE_WIDTH`    | `config.width` is not a number in `(0, 1]`                  |
| `INVALID_CONFIG`         | A known config field has the wrong type or value            |
| `INVALID_EXT`            | An `ext` node is missing or malforms its required fields    |

## 11. What this document does not specify

- Inline content and marks inside block nodes → `03-inlines.md`, `04-marks.md`
- The resolution of references and numbering → `05-references.md`
- Extension details → `06-extensions.md`
- Visual rules: fonts, spacing, page geometry, page breaks, and marker glyphs for unordered lists → style profiles
- Block content inside table cells (version 1.0 cells are inline-only) → future revisions
- Normalization rules → `08-normalization.md`
- Conformance fixtures and the full error code registry → `09-conformance.md`
