# 02 Block Nodes

**Status:** Stable
**Version:** 1.0
**Published:** December 16, 2026
**Normative:** Yes

---

This document specifies the **block nodes** of the HTDC Schema. Block nodes are the structural elements of a document: sections, headings, tables of contents, paragraphs, code blocks, lists, tables, figures, images, and bibliographies. They occupy the flow of the document and may contain other block nodes or inline content.

Inline text is specified in `03-inlines.md`. Marks (italic, bold, code, links, subscript, and superscript) are specified in `04-marks.md`.

Version 1.0 defines lists as `list` nodes carrying a required `listType`, with entries represented by `listItem` nodes. Ordered lists select a marker from the defined inventory, unordered lists use bullets, and definition lists pair each term with a description. Marker glyphs and term-description layout are consumer concerns.

Version 1.0 defines tables with the HTML table structure: a `table` contains row groups, a row group contains rows, and a row contains header or data cells.

Version 1.0 defines section pagination: a section may declare where its page begins and how its pages are numbered.

Version 1.0 defines `tableOfContents` nodes that mark where a consumer generates a table of contents from the document's headings.

Version 1.0 defines `codeBlock` nodes for verbatim, preformatted text such as source code.

Version 1.0 defines bibliographies as `bibliography` nodes containing `bibliographyEntry` nodes modeled on BibTeX records.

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
| `title`    | `array`  | Inline nodes for a title                                     |
| `config`   | `object` | Node-specific author intent and options                      |

The rule for where fields go:

- **Content fields** (`contents`, `value`, `src`, `alt`, `caption`, `title`) carry the actual payload of the node. They are always top-level.
- **Structural fields** (`type`, `id`) describe identity. They are always top-level.
- **Config fields** (`config.*`) carry author intent and per-node options. They are always optional and always have documented defaults.

A node that carries no content (e.g. `thematicBreak` or `tableOfContents`) needs no content field and may consist of only `type` and an optional `id`. A node that carries no options omits `config` entirely; an empty `config` object is valid but SHOULD be omitted.

Every block node MAY carry the following generic config field:

| Field               | Type      | Default | Purpose                                                        |
|---------------------|-----------|---------|----------------------------------------------------------------|
| `config.screenOnly` | `boolean` | `false` | Present on screen but excluded from print by the style profile |

`config.screenOnly` is author intent, not a styling instruction. It states that the node belongs to a screen-only layer of the document; how that layer is rendered is a style-profile concern. A node with `screenOnly: true` is still part of the document AST and MUST NOT be dropped during normalization.

Unknown fields inside `config` MUST be ignored rather than rejected. This allows producers to carry directive options that a given consumer does not understand.

### 1.1 Flow nodes and restricted nodes

Block nodes fall into two categories:

**Flow nodes** may appear anywhere a block is legal: in `root`, in `section.contents`, in `blockquote.contents`, in `figure.contents`, in `abstract.contents`, and inside a `listItem` or table cell after any leading inline content (see §6.2 and §7.5). These are the nodes a document is made of.

**Restricted nodes** may appear only in a specific position:

- `listItem` only inside `list.contents`.
- `tableHead`, `tableBody`, and `tableFoot` only inside `table.contents`.
- `tableRow` only inside the contents of a row group (`tableHead`, `tableBody`, or `tableFoot`).
- `tableHeaderCell` and `tableDataCell` only inside `tableRow.contents`.
- `bibliographyEntry` only inside `bibliography.contents`.
- A nested `list` inside a `listItem` is a flow node, but the `listItem` itself remains restricted.

A restricted node appearing anywhere else is invalid (`INVALID_NODE_POSITION`).

### 1.2 Node IDs

Any block node MAY carry an `id`. IDs MUST be unique within a document. IDs MUST match `[A-Za-z][A-Za-z0-9_-]*`. IDs are the targets of `ref` and `footnoteRef` nodes (see `05-references.md` and §11).

Only some block types are referenceable in version 1.0: `section`, `heading1`–`heading4`, `figure`, and `table`. Other block nodes may carry an `id`, but a `ref` that targets them is invalid (`INVALID_REF_TARGET`). A `footnote` is not a `ref` target; a `footnoteRef` targets it instead.

An `id` is structural, not presentational. It is never rendered as text or as an anchor unless a style profile explicitly requests it.

## 2. Container nodes

Container nodes hold other block nodes in their `contents`. Their `contents` array MUST contain at least one block node; an empty container is invalid (`EMPTY_CONTAINER`).

### 2.1 `section`

A grouping of blocks. Sections are what renderers use for page-level decisions—where a page begins and how pages are numbered—and what `ref` nodes target when referring to "the section on X."

```json
{
  "type": "section",
  "id": "intro",
  "config": {
    "pagination": {
      "break": "newPage",
      "numbering": { "format": "decimal", "start": 1 }
    }
  },
  "contents": [
    { "type": "heading1", "contents": [{ "type": "text", "value": "Introduction" }] },
    { "type": "paragraph", "contents": [{ "type": "text", "value": "…" }] }
  ]
}
```

| Field               | Required | Notes                              |
|---------------------|----------|------------------------------------|
| `contents`          | Yes      | Array of flow block nodes, non-empty |
| `config.pagination` | No       | Section pagination; see §2.1.1     |
| `config.screenOnly` | No       | Boolean; see §1                    |

A section's heading is simply its first child if that child is a heading; renderers MAY use that heading for numbering and page-break decisions, but the schema does not require it. A section without a leading heading is valid.

Sections may nest. Nesting depth is not limited by this specification, but producers SHOULD NOT nest sections more than six levels deep.

#### 2.1.1 Section pagination

`config.pagination` is the only place in the document model where page breaks and page numbering are defined. It is OPTIONAL. A section without `config.pagination` declares no page break of its own and leaves the page-numbering state unchanged; its content simply follows the preceding content.

| Field                                 | Type      | Default                          | Purpose                                                                              |
|---------------------------------------|-----------|----------------------------------|--------------------------------------------------------------------------------------|
| `config.pagination.break`             | `string`  | `"continuous"`                   | How the section begins: `"continuous"`, `"newPage"`, `"oddPage"`, or `"evenPage"`     |
| `config.pagination.numbering`         | `object`  | Inherited                        | Page-number state for this section                                                   |
| `config.pagination.numbering.format`  | `string`  | Inherited; `"decimal"` initially | `"decimal"`, `"lower-alpha"`, `"upper-alpha"`, `"lower-roman"`, or `"upper-roman"`   |
| `config.pagination.numbering.start`   | `integer` | Continues                        | Integer ≥ 1; restart the page counter at this value                                   |
| `config.pagination.numbering.include` | `boolean` | Inherited; `true` initially      | Whether page numbers are displayed on this section's pages                            |

A `config.pagination` object with no fields is valid and has no effect. Unknown fields inside `config.pagination` are ignored, as everywhere inside `config`.

**Breaks.** `config.pagination.break` describes how the section begins relative to the content before it:

| Value        | Meaning                                                                                        |
|--------------|------------------------------------------------------------------------------------------------|
| `continuous` | The section begins on the current page. The renderer may still break at a natural boundary.    |
| `newPage`    | The section begins on a new page.                                                              |
| `oddPage`    | The section begins on the next odd-numbered physical page; a blank page is inserted if needed. |
| `evenPage`   | The section begins on the next even-numbered physical page; a blank page is inserted if needed. |

Odd and even breaks refer to the physical page position, counted from the first page of the rendered document, not to the displayed page number; a numbering restart therefore does not change which pages are odd or even. For the first section of a document, `break` has no effect because there is no preceding content, so a leading `newPage` never creates a blank first page.

**Numbering.** Page numbering has two independent state variables: the counter value of the section's first page and the display format. A renderer resolves them in document order.

- `numbering.start` sets the counter for this section's first page. On the first section it starts numbering; on any later section it restarts numbering. If it is absent, the counter continues from the preceding section.
- `numbering.format` changes only how the counter is displayed. Changing the format does not restart the counter. Roman and alphabetic formats are presentations of the same integer counter.
- `numbering.include` controls whether page numbers are displayed on pages belonging to this section. When it is `false`, the numbers are suppressed but the counter still advances, so a later section that re-enables display continues from the correct value.

For the first section of a document, the initial state is a counter of `1`, format `"decimal"`, and `include` set to `true`. Each field that a later section omits is inherited from the preceding section. Changing `numbering.include` or `numbering.format` therefore affects later sections until they override it, while each `numbering.start` restarts the counter.

Page numbers are computed at render time and are never stored in the AST. A producer MUST NOT write a rendered page number into `contents`.

**Nesting.** Sections may nest. Pagination is resolved in document order: a nested section's `config.pagination` takes effect where that section begins, and its state is inherited by sections that follow it, whether they are siblings or descendants. "The preceding section" means the closest section that begins earlier in document order.

**No sections.** A document whose flow contains no `section` nodes has no schema-defined pagination. The style profile chooses page breaks, and page numbering, if any, begins at `1` in decimal format.

**Pagination versus page geometry.** Pagination records author intent about page boundaries and page numbers. Page size, margins, column layout, and the placement of page numbers in a running header or footer remain style-profile concerns. A style profile MAY realize a break differently in a given medium, but it MUST NOT silently change the requested page-number value or format.

### 2.2 `abstract`

A document abstract. Renderers typically place it at the top of the first page, styled differently from body text, and do not number it.

```json
{
  "type": "abstract",
  "contents": [
    { "type": "paragraph", "contents": [{ "type": "text", "value": "This paper…" }] }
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

A figure: a block of content (typically a single `image`, but possibly several blocks) with a caption and an optional number.

```json
{
  "type": "figure",
  "id": "fig-arch",
  "contents": [
    { "type": "image", "src": "./arch.png", "alt": "System architecture" }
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

`caption` is inline content, so captions may contain bold, links, and references. A figure without a caption is valid but SHOULD be avoided; it has no title, so a `title` reference falls back to the label and number (`05-references.md` §3).

When `config.numbered` is true, the renderer assigns the figure a number in document order, scoped to the enclosing section if the style profile requests section-scoped numbering. The number is not stored in the AST.

## 3. Headings

Headings are the structural markers that introduce sections of the body. HTDC Schema defines four heading levels, `heading1` (highest) through `heading4` (lowest). The document title and subtitle are metadata (`meta.title`, `meta.subtitle`), not heading nodes, and do not participate in this hierarchy.

```json
{
  "type": "heading2",
  "id": "the-acronym",
  "contents": [{ "type": "text", "value": "The acronym" }],
  "config": { "numbered": true }
}
```

| Field            | Required | Notes                                      |
|------------------|----------|--------------------------------------------|
| `contents`       | Yes      | Array of inline nodes, non-empty           |
| `config.numbered`    | No       | Boolean; whether the heading is numbered   |
| `config.screenOnly` | No    | Boolean; see §1                            |

`heading1`, `heading2`, `heading3`, and `heading4` are the only heading types. `heading5`, `heading6`, and other heading-like types are not defined in version 1.0 and are invalid (`UNKNOWN_NODE_TYPE`).

### 3.1 Numbering

`config.numbered` expresses author intent: when true, the heading participates in automatic numbering. The actual number (for example, `2.1`) is computed at render time from the heading hierarchy and the style profile; it is never stored in the AST.

The default is `true` for `heading1`, `heading2`, and `heading3`, and `false` for `heading4`, so a producer can omit `config` entirely for the common case. A style profile MAY ignore numbering or replace it with its own presentation.

Numbering is not text content. Producers MUST NOT store rendered heading numbers in `contents`.

### 3.2 Page-break behavior

Headings do not define page breaks. Page breaks are defined at section boundaries through `section.config.pagination` (§2.1.1). A style profile may additionally require, for example, that a level 1 heading begin on a new page, but such rules are presentation and do not change the document model.

### 3.3 `tableOfContents`

A `tableOfContents` is a flow node that reserves a position for a generated table of contents. It stores no entries, no links, and no page numbers; a consumer computes all of them at render time from the document's headings.

```json
{
  "type": "tableOfContents",
  "title": [{ "type": "text", "value": "Contents" }],
  "config": { "depth": 3 }
}
```

| Field               | Required | Notes                                                       |
|---------------------|----------|-------------------------------------------------------------|
| `title`             | No       | Inline content for the list title, for example "Contents"   |
| `config.depth`      | No       | Integer 1–4; deepest heading level to include. Default `3`  |
| `config.screenOnly` | No       | Boolean; see §1                                             |

The entries of a `tableOfContents` are the `heading1` through `heading4` nodes in the document, in document order, including headings nested inside sections and other flow containers. A heading is included when its level is less than or equal to `config.depth`: with the default depth of `3`, `heading1`, `heading2`, and `heading3` produce entries and `heading4` does not. Headings inside `footnote` definitions are not document headings for this purpose and do not produce entries.

`title` is optional inline content, not a heading node. Because it is not a heading, it is not an entry itself. A producer that uses a separate heading before the `tableOfContents` should expect that heading to appear as an entry, because it is a document heading; producers SHOULD use `title` when they need a list title that is not an entry. An empty `title` array is valid but contributes no title and SHOULD be omitted.

Each entry is rendered from the heading's `contents` at render time. If the heading participates in automatic numbering (`config.numbered`), its computed number is part of the entry; heading text is never copied into the `tableOfContents` node. Entry nesting, leader dots, page numbers, indentation, and the presentation of the title are style-profile concerns. A consumer MAY omit page numbers when the output has no pages.

A `tableOfContents` has no `contents` or `value`; a node with only `type` is valid and uses the default depth. If the document has no qualifying headings, the table is empty, which is not a validation error. A document MAY contain more than one `tableOfContents`, and each one is resolved independently; in version 1.0 their entries can differ only through `config.depth`. A `tableOfContents` may carry an `id`, but it is not a referenceable target in version 1.0.

A `tableOfContents` is a flow node and may appear anywhere a block is legal. Producers SHOULD place it at the position where the generated list should appear, usually after the document's title material and before the first section it lists.

## 4. Paragraphs

`paragraph` is a block of continuous text that develops a single idea or topic.

```json
{
  "type": "paragraph",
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

## 5. Code blocks

A `codeBlock` is verbatim, preformatted text: source code, configuration, command output, or any other text whose whitespace is significant. Unlike the inline `text` node, a code block preserves spaces, tabs, and line breaks exactly as stored.

```json
{
  "type": "codeBlock",
  "value": "function greet(name) {\n    return `Hello, ${name}`;\n}\n",
  "config": { "language": "javascript" }
}
```

### 5.1 `codeBlock`

| Field               | Required | Notes                                                     |
|---------------------|----------|-----------------------------------------------------------|
| `value`             | Yes      | Verbatim text; spaces, tabs, and newlines are preserved   |
| `config.language`   | No       | Non-empty language identifier, for example `"javascript"` |
| `config.screenOnly` | No       | Boolean; see §1                                           |

A `codeBlock` is a flow node. It has no `contents` and no inline children. Its `value` is plain Unicode text, not markup: consumers MUST render it literally and MUST NOT interpret it as HTML, Markdown, or any other syntax, or parse inline markup inside it. An empty `value` is valid but contributes nothing and SHOULD be omitted.

Newlines inside `value` are content. A `codeBlock` is the one block type where a producer stores line breaks inside a string rather than using `lineBreak`; the `lineBreak` node separates flow blocks, while a `codeBlock` is a single verbatim unit.

`config.language` names the language for syntax highlighting. It is a hint: a consumer MAY ignore it, and a consumer that does not support the named language MUST still render the text literally. The schema does not define a language inventory; producers SHOULD use a lowercase token such as `javascript`, `python`, `json`, `bash`, `html`, or `plaintext`. An empty language string is invalid (`INVALID_CODE_BLOCK`). Syntax highlighting, themes, line numbering, wrapping, and code typography are style-profile concerns.

A `codeBlock` is neither numbered nor referenceable. To give a code listing a caption or a number, wrap it in a `figure` and set `config.label`, for example `"Listing"`; the figure owns the caption and number.

## 6. Lists

A list is an ordered, unordered, or definition list. A `list` node carries a `listType`, and its entries are `listItem` nodes. In an unordered or ordered list, each `listItem` is one entry. In a definition list, each `listItem` is a term and its description.

```json
{
  "type": "list",
  "listType": "ordered",
  "config": { "marker": "lower-alpha-parenthesis", "start": 1 },
  "contents": [
    {
      "type": "listItem",
      "contents": [
        { "type": "text", "value": "Case one" },
        {
          "type": "list",
          "listType": "unordered",
          "contents": [
            { "type": "listItem", "contents": [{ "type": "text", "value": "Detail" }] }
          ]
        }
      ]
    }
  ]
}
```

### 6.1 `list`

| Field            | Required | Notes                                                     |
|------------------|----------|-----------------------------------------------------------|
| `contents`       | Yes      | Array of `listItem` nodes, non-empty                       |
| `listType`       | Yes      | `"unordered"`, `"ordered"`, or `"definition"`              |
| `config.start`   | No       | Integer ≥ 0; default `1`; only meaningful for ordered lists |
| `config.marker`  | No       | Ordered marker; default `"decimal"`; see §6.3             |
| `config.screenOnly` | No    | Boolean; see §1                                           |

`listType` is REQUIRED. A list without `listType`, or with a value outside the three defined values, is invalid (`INVALID_LIST_TYPE`).

- `"unordered"` — unordered list. Items are introduced by bullets supplied by the style profile.
- `"ordered"` — ordered list. Items are introduced by the marker selected by `config.marker`, or by the style profile when `config.marker` is absent.
- `"definition"` — definition list. Each `listItem` pairs a term with a description; see §6.2.1. Items have no bullet or ordered marker.

### 6.2 `listItem`

A `listItem` is a single entry in a `list`. It is restricted: it may appear only inside `list.contents`.

| Field      | Required | Notes                                                       |
|------------|----------|-------------------------------------------------------------|
| `contents` | Yes      | Leading inline nodes, followed by flow block nodes          |

A `listItem` is a mixed container. Its `contents` array holds:

- An optional leading run of inline nodes, which is the item's own text; and
- Zero or more flow block nodes, which follow the inline content.

Inline nodes MUST come before the first block node. An inline node that appears after a block node is invalid (`INVALID_ITEM_CONTENT`). To place text after a block, wrap it in a `paragraph`.

A `listItem` MUST contain either non-whitespace leading text, a resolving `ref`, `citation`, or `footnoteRef`, or at least one flow block node. An empty `listItem` is invalid (`INVALID_ITEM_CONTENT`).

Because any flow block is allowed, a `listItem` may contain paragraphs, code blocks, images, figures, tables, blockquotes, and any number of nested `list` nodes. A restricted node such as `tableRow` or `bibliographyEntry` remains invalid inside a `listItem` (`INVALID_ITEM_CONTENT`).

```json
{
  "type": "listItem",
  "contents": [
    { "type": "paragraph", "contents": [{ "type": "text", "value": "A rich item may hold several blocks." }] },
    { "type": "codeBlock", "value": "one\ntwo\n", "config": { "language": "plaintext" } },
    { "type": "list", "listType": "unordered", "contents": [{ "type": "listItem", "contents": [{ "type": "text", "value": "Nested detail" }] }] }
  ]
}
```

The same item may instead begin with an inline run, for example `[{ "type": "text", "value": "Steps:" }, { "type": "list", ... }]`. Inline content always comes first.

The marker itself (bullet or ordered marker) is not part of the item's contents. It is generated by the renderer from the list type, the item's position, and the list's `config.marker`. Structural blocks in a `listItem` do not change how the marker is generated.

#### 6.2.1 Definition-list items

In a definition list, a `listItem` is a term-description pair. The leading inline run is the term, and the flow block nodes that follow are the description.

- The term is REQUIRED. It MUST contain non-whitespace text or a resolving `ref`, `citation`, or `footnoteRef`; a term that is empty or only whitespace is invalid (`INVALID_ITEM_CONTENT`).
- The description is REQUIRED. A definition-list item MUST contain at least one flow block node after its term; an item with a term but no description block is invalid (`INVALID_ITEM_CONTENT`).

The description may contain any flow content, so a term may be followed by paragraphs, lists, code blocks, figures, tables, or any other flow node. The flow blocks are rendered in order as the description of the term. The mixed-container ordering rules in §6.2 still apply: inline content comes first, and an inline node after a block is invalid.

```json
{
  "type": "list",
  "listType": "definition",
  "contents": [
    {
      "type": "listItem",
      "contents": [
        { "type": "text", "value": "Schema", "marks": [{ "type": "bold" }] },
        { "type": "paragraph", "contents": [{ "type": "text", "value": "A description of document structure." }] }
      ]
    },
    {
      "type": "listItem",
      "contents": [
        { "type": "text", "value": "Node" },
        { "type": "paragraph", "contents": [{ "type": "text", "value": "One object in the document tree." }] },
        { "type": "list", "listType": "unordered", "contents": [{ "type": "listItem", "contents": [{ "type": "text", "value": "Nodes may carry an ID." }] }] }
      ]
    }
  ]
}
```

A definition list has no bullet or ordered marker, so `config.marker` MUST NOT be set on a definition list. Each item defines one term; to define several terms, use several items. The typographic relationship between term and description — emphasis, indentation, separators, and whether a description starts on the same line — is chosen by the style profile.

### 6.3 Ordered-list markers

`config.marker` selects the ordered marker for an `ordered` list. The following values are defined:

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

The default is `"decimal"`. A `config.marker` value not in this table is invalid (`INVALID_LIST_MARKER`). Markers are only defined for ordered lists; a producer MUST NOT set `config.marker` on an `unordered` or `definition` list.

`config.marker` records the author's chosen marker. It does not record numbering state: counters are always resolved at render time.

`config.marker` is a per-list value, so the schema remains usable without a document-level marker palette. A style profile MAY impose cross-list consistency, for example by fixing one marker per intent across the document.

### 6.4 `config.start`

An ordered list starts its counter at `config.start` (default `1`) and increments by one per item. Each list restarts its counter independently; a nested list is a separate list. `hierarchical-decimal` renders a nested ordered item by prefixing its counter with the counters of its ordered ancestors.

### 6.5 Nesting and mixed lists

Lists may nest: a `listItem` may contain any number of nested `list` nodes as flow block content. Each nested list has its own `listType` and, when ordered, its own `config.marker`. Ordered, unordered, and definition lists may therefore be mixed at different depths.

The schema does not impose a maximum nesting depth. A style profile MAY impose one; producers targeting a profile MUST respect that profile's limit.

## 7. Tables

Tables follow the HTML table model: a `table` contains row groups, a row group contains rows, and a row contains cells. A cell is either a header cell (`tableHeaderCell`) or a data cell (`tableDataCell`). A table may carry an inline caption and may participate in numbering.

```json
{
  "type": "table",
  "id": "tbl-markers",
  "caption": [{ "type": "text", "value": "Ordered-list markers" }],
  "contents": [
    {
      "type": "tableHead",
      "contents": [
        {
          "type": "tableRow",
          "contents": [
            {
              "type": "tableHeaderCell",
              "config": { "scope": "col" },
              "contents": [{ "type": "text", "value": "Marker" }]
            },
            {
              "type": "tableHeaderCell",
              "config": { "scope": "col" },
              "contents": [{ "type": "text", "value": "Form" }]
            }
          ]
        }
      ]
    },
    {
      "type": "tableBody",
      "contents": [
        {
          "type": "tableRow",
          "contents": [
            { "type": "tableDataCell", "contents": [{ "type": "text", "value": "decimal" }] },
            { "type": "tableDataCell", "contents": [{ "type": "text", "value": "1." }] }
          ]
        },
        {
          "type": "tableRow",
          "contents": [
            { "type": "tableDataCell", "contents": [{ "type": "text", "value": "lower-alpha" }] },
            { "type": "tableDataCell", "contents": [{ "type": "text", "value": "a." }] }
          ]
        }
      ]
    }
  ],
  "config": { "label": "Table", "numbered": true }
}
```

### 7.1 HTML correspondence

| HTML element or attribute | HTDC Schema |
|---------------------------|-------------|
| `<table>`                 | `table` |
| `<caption>`               | `table.caption` (inline content) |
| `<thead>`, `<tbody>`, `<tfoot>` | `tableHead`, `tableBody`, `tableFoot` |
| `<tr>`                    | `tableRow` |
| `<th>`                    | `tableHeaderCell` |
| `<td>`                    | `tableDataCell` |
| `<th scope="…">`          | `config.scope` on `tableHeaderCell` |
| `colspan`, `rowspan`      | `config.colspan`, `config.rowspan` on `tableHeaderCell` or `tableDataCell` |

Column groups (`colgroup` and `col`) are not defined in version 1.0, because they exist mainly to carry presentational column widths; a style profile owns column presentation. Tables therefore describe structure and semantics, not layout.

As in HTML, a cell may contain flow content: leading inline text followed by flow block nodes (§7.5).

### 7.2 `table`

| Field              | Required | Notes                                                   |
|--------------------|----------|---------------------------------------------------------|
| `contents`         | Yes      | Array of `tableHead`, `tableBody`, and `tableFoot` nodes             |
| `caption`          | No       | Array of inline nodes                                   |
| `config.label`     | No       | String; default `"Table"`. Used in numbering: "Table 1" |
| `config.numbered`  | No       | Boolean; default `true`                                 |
| `config.screenOnly` | No      | Boolean; see §1                                         |

`table.contents` MUST contain at least one `tableBody` node. It MAY contain at most one `tableHead` and at most one `tableFoot`; when present, `tableHead` MUST be the first row group and `tableFoot` MUST be the last. A row group with an empty `contents` array makes the table invalid (`INVALID_TABLE_STRUCTURE`).

`table.caption` is inline content. It is rendered as the table's caption, not as a heading, and does not participate in the heading hierarchy. A table without a caption has no title, so a `title` reference falls back to the label and number (`05-references.md` §3).

As with figures, `config.label` supplies the word used in numbering ("Table 1") and `config.numbered` controls whether the table takes part in numbering. The number is assigned at render time and is never stored in the AST.

### 7.3 `tableHead`, `tableBody`, `tableFoot`

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of `tableRow` nodes, non-empty       |

`tableHead` holds header rows, `tableBody` holds body rows, and `tableFoot` holds footer rows. The distinction is semantic: a style profile decides how each group is presented and whether it repeats across pages. Row groups are restricted to `table.contents`.

### 7.4 `tableRow`

| Field      | Required | Notes                                |
|------------|----------|--------------------------------------|
| `contents` | Yes      | Array of `tableHeaderCell` or `tableDataCell` nodes, non-empty |

A row MAY mix header and data cells. A header cell in a body row identifies the row, so a table with headers in its first column does not need a separate `tableHead`.

### 7.5 `tableHeaderCell` and `tableDataCell`

| Field               | Required | Notes                                                        |
|---------------------|----------|--------------------------------------------------------------|
| `contents`          | Yes      | Leading inline nodes, followed by flow block nodes; may be empty |
| `config.scope`      | No       | `tableHeaderCell` only: `"row"`, `"col"`, `"rowgroup"`, or `"colgroup"`   |
| `config.colspan`    | No       | Integer ≥ 1; default `1`                                     |
| `config.rowspan`    | No       | Integer ≥ 1; default `1`                                     |
| `config.screenOnly` | No       | Boolean; see §1                                              |

`tableHeaderCell` is a header cell and `tableDataCell` is a data cell. The distinction is semantic, not visual; a style profile chooses whether header cells are bold, shaded, or otherwise distinguished.

`config.scope` is meaningful only on `tableHeaderCell`, and declares whether the header applies to its row, its column, its row group, or its column group. A `config.scope` value outside the four defined values, or a `config.scope` on a `tableDataCell`, is invalid (`INVALID_CONFIG`).

`config.colspan` and `config.rowspan` follow HTML semantics: they state how many columns or rows the cell occupies. Both default to `1`; any other non-integer or a value below `1` is invalid (`INVALID_CELL_SPAN`). The schema does not require a rectangular grid; a table whose rows do not describe a consistent grid is still structurally valid, and a validator MAY report it as a warning.

A table cell is a mixed container, like a `listItem`. Its `contents` array may hold an optional leading run of inline nodes followed by flow block nodes. Inline nodes MUST precede the first block node; an inline node after a block node is invalid (`INVALID_CELL_CONTENT`). To place text after a block, wrap it in a `paragraph`. A cell whose `contents` is empty is valid.

The leading inline run is the cell's own text and is rendered as a paragraph. A cell that needs several paragraphs, a list, a code block, a figure, or any other flow content stores those nodes directly in `contents` after any leading inline run. Restricted nodes such as `tableRow` or `bibliographyEntry` remain invalid inside a cell (`INVALID_CELL_CONTENT`).

```json
{
  "type": "tableDataCell",
  "contents": [
    { "type": "paragraph", "contents": [{ "type": "text", "value": "First paragraph." }] },
    { "type": "paragraph", "contents": [{ "type": "text", "value": "Second paragraph." }] }
  ]
}
```

## 8. Bibliography

A bibliography is a structured list of works. HTDC Schema models entries after BibTeX records but stores them as JSON objects with plain Unicode text, not BibTeX or LaTeX source.

```json
{
  "type": "bibliography",
  "id": "bibliography",
  "contents": [
    {
      "type": "bibliographyEntry",
      "key": "knuth1984",
      "entryType": "book",
      "fields": {
        "author": "Donald E. Knuth",
        "title": "The TeXbook",
        "publisher": "Addison-Wesley",
        "year": "1984"
      }
    }
  ]
}
```

### 8.1 `bibliography`

| Field               | Required | Notes                                            |
|---------------------|----------|--------------------------------------------------|
| `contents`          | Yes      | Array of `bibliographyEntry` nodes, non-empty    |
| `config.screenOnly` | No       | Boolean; see §1                                  |

A `bibliography` is a flow node. It carries no title of its own; a producer that wants a heading places a heading node before it. The style profile decides how entries are formatted, ordered, and labeled. The order of `contents` is the stored order; a style profile MAY reorder entries for a citation style.

`bibliography` has no other config fields in version 1.0.

### 8.2 `bibliographyEntry`

| Field               | Required | Notes                                            |
|---------------------|----------|--------------------------------------------------|
| `key`               | Yes      | BibTeX citation key; unique across the document  |
| `entryType`         | Yes      | BibTeX entry type; see §8.3                      |
| `fields`            | Yes      | BibTeX field names mapped to plain strings       |
| `id`                | No       | Optional document ID; see §1.2                   |
| `config.screenOnly` | No       | Boolean; see §1                                  |

`bibliographyEntry` nodes may appear only in `bibliography.contents`.

`key` identifies the work. It MUST match `[A-Za-z0-9][A-Za-z0-9._:+/-]*`, MUST be non-empty, and MUST be unique among all bibliography entries in the document. Keys are case-sensitive. The key is the value a `citation` node targets (`03-inlines.md` §5); it is not a document ID and is not a `ref` target. Entries are numbered for citation purposes in document order across all bibliographies, starting at 1.

`entryType` MUST be one of the BibTeX entry types in §8.3. Entry types are lower-case.

`fields` MUST be an object. Each key MUST be a lower-case BibTeX field name matching `[a-z][a-z0-9-]*`, and each value MUST be a string. At least one field is required. Values are plain Unicode text: the producer MUST resolve or remove LaTeX commands, case-protection braces, math markup, and other BibTeX syntax before storing the value. The schema does not parse field values.

`author` and `editor` use BibTeX's `and`-separated name-list form. `pages` uses BibTeX's range notation (for example `"1--10"`). The schema treats both as opaque strings; a consumer MAY parse them.

These field names have their BibTeX meanings:

| Field          | Meaning                              | Example                                      |
|----------------|--------------------------------------|----------------------------------------------|
| `author`       | Author name list                     | `"Donald E. Knuth and Leslie Lamport"`       |
| `editor`       | Editor name list                     | `"Donald E. Knuth"`                          |
| `title`        | Title of the work                    | `"The TeXbook"`                              |
| `year`         | Year of publication                  | `"1984"`                                     |
| `journal`      | Journal name (article)               | `"Acta Informatica"`                         |
| `booktitle`    | Book or proceedings title            | `"Proceedings of the Symposium"`             |
| `publisher`    | Publisher                            | `"Addison-Wesley"`                           |
| `address`      | Publisher or organization address    | `"Reading, MA"`                              |
| `edition`      | Edition                              | `"2"`                                        |
| `volume`       | Volume                               | `"12"`                                       |
| `number`       | Issue or report number               | `"3"`                                        |
| `pages`        | Page range                           | `"1--10"`                                    |
| `month`        | Month                                | `"July"`                                     |
| `note`         | Free-form note                       | `"Translated by the author"`                 |
| `url`          | URL                                  | `"https://example.com"`                      |
| `doi`          | DOI                                  | `"10.1000/xyz123"`                           |
| `isbn`         | ISBN                                 | `"978-0-201-13447-6"`                        |
| `issn`         | ISSN                                 | `"0001-0782"`                                |
| `school`       | School (thesis)                      | `"Stanford University"`                      |
| `institution`  | Institution (technical report)       | `"Bell Labs"`                                |
| `organization` | Organization                         | `"ACM"`                                      |
| `howpublished` | Publication description              | `"Web"`                                      |
| `chapter`      | Chapter number                       | `"3"`                                        |
| `series`       | Series name                          | `"Lecture Notes in Computer Science"`        |
| `type`         | Type of work                         | `"Technical Report"`                         |
| `eprint`       | Eprint identifier                    | `"arXiv:1234.5678"`                          |
| `eprinttype`   | Eprint archive                       | `"arXiv"`                                    |
| `urldate`      | Date the URL was accessed            | `"2026-12-11"`                                |
| `language`     | Language                             | `"en"`                                       |
| `crossref`     | Key of a related entry               | `"knuth1984"`                                |

Additional lower-case field names are allowed; a consumer SHOULD preserve them. The schema does not enforce the per-entry-type required fields of BibTeX; a consumer MAY report incomplete entries as its own diagnostic.

### 8.3 Entry types

| Entry type      | Meaning                                            |
|-----------------|----------------------------------------------------|
| `article`       | Journal article                                    |
| `book`          | Book with a publisher                              |
| `booklet`       | Printed work without a publisher                   |
| `conference`    | Conference paper; equivalent to `inproceedings`    |
| `inbook`        | Part or chapter of a book                          |
| `incollection`  | Part of a book with its own title                  |
| `inproceedings` | Conference proceedings paper                       |
| `manual`        | Technical documentation                            |
| `mastersthesis` | Master's thesis                                    |
| `misc`          | Work that does not fit another type                |
| `phdthesis`     | Doctoral thesis                                    |
| `proceedings`   | Conference proceedings                             |
| `techreport`    | Technical report                                   |
| `unpublished`   | Work not formally published                        |

Other BibTeX entry types are invalid in version 1.0 (`INVALID_BIBLIOGRAPHY`). A producer that needs a biblatex-only type may use an extension or wait for a future revision.

## 9. Images

### 9.1 `image`

An image interspersed in the flow.

```json
{
  "type": "image",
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

An `image` is a flow node and MAY appear anywhere a block is legal. To give an image a caption or a figure number, wrap it in a `figure` (§2.4).

### 9.2 Images inside figures

When an `image` is the content of a `figure`, the figure owns the caption and number. The image node itself remains caption-free and only carries `src`, `alt`, and its config.

## 10. Line breaks and thematic breaks

### 10.1 `lineBreak`

An explicit line break in the flow.

| Field           | Required | Notes                                      |
|-----------------|----------|--------------------------------------------|
| `config.count`  | No       | Integer ≥ 1; default `1`                   |

A `lineBreak` with `config.count: 2` represents two consecutive line breaks. Producers SHOULD use paragraph boundaries instead of runs of `lineBreak` nodes to express separation between prose blocks; `lineBreak` is for breaks that are part of the content.

`lineBreak` is also the one node type valid in an inline position, where it breaks the line inside its owning block rather than separating blocks. That use, including how a `lineBreak` is classified in a mixed container, is specified in `03-inlines.md` §3.2.

### 10.2 `thematicBreak`

A thematic break between blocks.

```json
{ "type": "thematicBreak" }
```

`thematicBreak` has no content and no config fields in version 1.0. Its visual form is chosen by the style profile.

## 11. Footnotes

A footnote attaches a numbered note to a position in the text. It has two parts: a `footnoteRef` inline marker placed where the note is cited (`03-inlines.md` §6), and a `footnote` block node that holds the note's content. The marker identifies its definition by ID, and the content is stored once in that definition.

```json
{
  "type": "paragraph",
  "contents": [
    { "type": "text", "value": "The result follows from a classical argument" },
    { "type": "footnoteRef", "target": "fn-classical" },
    { "type": "text", "value": "." }
  ]
}
```

```json
{
  "type": "footnote",
  "id": "fn-classical",
  "contents": [
    { "type": "paragraph", "contents": [{ "type": "text", "value": "See the appendix for the full proof." }] }
  ]
}
```

### 11.1 `footnote`

| Field               | Required | Notes                                                        |
|---------------------|----------|--------------------------------------------------------------|
| `id`                | Yes      | Target of a `footnoteRef`; see §1.2                          |
| `contents`          | Yes      | Array of flow block nodes, non-empty                         |
| `config.screenOnly` | No       | Boolean; see §1                                              |

A `footnote` is a flow node and a container. Its `contents` array holds at least one flow block node, so a note may contain paragraphs, lists, code blocks, figures, or any other flow content. A `footnote` MUST carry an `id`, because a `footnoteRef` targets it. A `footnote` MUST NOT contain another `footnote`.

A `footnote` is a definition, not displayed content. Its position in the flow does not determine where its text appears, and a consumer MUST NOT render its contents at the point where the node appears. A consumer renders the definition where the style profile places footnotes: at the bottom of the page that carries the marker, at the end of the section, or in a separate endnotes list. The consumer links each marker to its definition. Placement, continuation across pages, separators, and the choice between footnotes and endnotes are style-profile concerns.

A footnote is independent of section pagination. Footnote markers form their own sequence; they do not consume page numbers, heading numbers, figure numbers, or table numbers, and page numbering does not restart when a footnote appears.

### 11.2 Numbering and resolution

Footnote numbers are assigned in document reading order to the first `footnoteRef` that targets each definition. The first definition referenced becomes footnote 1, the next newly referenced definition becomes footnote 2, and so on. A second reference to the same footnote renders the same number. Numbers are never stored; a consumer computes them at render time.

Every `footnoteRef` MUST resolve to a `footnote` in the same document (`INVALID_FOOTNOTE_REF_TARGET`, defined in `03-inlines.md` §8). Forward references are allowed: the definition may appear after the reference. A `footnote` that no `footnoteRef` targets has no number and is not rendered.

The visual form of the marker — superscript, bracketed, or parenthesized — and the punctuation around it are style-profile concerns. The marker's text is the footnote number; a consumer MUST NOT use the target ID or the note text as the marker.

## 12. Extensions

The namespaced extension node defined in `06-extensions.md` is a flow node and MAY appear anywhere a block is legal:

```json
{ "type": "extension", "namespace": "example", "name": "chart", "data": {} }
```

Consumers that do not recognize an extension MUST ignore it and MUST NOT fail validation because of it. A malformed `extension` node is invalid (`INVALID_EXT`).

## 13. Validation and error codes

The following error codes are produced during block validation. They are part of the public API of this specification and MUST NOT change without a major version bump. Each error carries a JSON Pointer in `path` identifying the offending location.

| Code                     | Condition                                                   |
|--------------------------|-------------------------------------------------------------|
| `UNKNOWN_NODE_TYPE`      | A block node's `type` is not defined by this specification  |
| `MISSING_CONTENTS`       | A node requires `contents` but it is absent or not an array |
| `EMPTY_CONTAINER`        | A container's `contents` array is empty                     |
| `INVALID_NODE_POSITION`  | A restricted node appears outside its permitted parent      |
| `INVALID_LIST_TYPE`      | `listType` is missing or not `unordered`, `ordered`, or `definition`            |
| `INVALID_LIST_MARKER`    | `config.marker` is unknown or used on a non-ordered list    |
| `INVALID_LIST_START`     | `config.start` is not an integer ≥ 0                        |
| `INVALID_ITEM_CONTENT`   | A `listItem` is empty, has inline content after a block, contains a restricted node, or lacks a term or description in a definition list |
| `INVALID_TABLE_STRUCTURE` | A table, row group, or row has an invalid shape or order   |
| `INVALID_CELL_CONTENT`   | A table cell has inline content after a block or contains a restricted node |
| `INVALID_CELL_SPAN`      | `config.colspan` or `config.rowspan` is not an integer ≥ 1  |
| `INVALID_CODE_BLOCK`     | A `codeBlock` has a missing or non-string `value`, or an empty `config.language` |
| `INVALID_TABLE_OF_CONTENTS` | `config.depth` is not an integer from 1 to 4            |
| `INVALID_FOOTNOTE`       | A `footnote` has no `id` or contains another `footnote`       |
| `INVALID_PAGINATION`     | `config.pagination` is not an object, or one of its fields has an invalid type or value |
| `INVALID_BIBLIOGRAPHY`   | A `bibliography` or `bibliographyEntry` has an invalid shape, key, entry type, or field |
| `DUPLICATE_BIBLIOGRAPHY_KEY` | Two bibliography entries declare the same `key`             |
| `INVALID_IMAGE_SRC`      | An `image` has a missing or empty `src`                       |
| `INVALID_IMAGE_WIDTH`    | `config.width` is not a number in `(0, 1]`                  |
| `INVALID_CONFIG`         | A known config field has the wrong type or value            |
| `INVALID_EXT`            | An `extension` node is missing or malforms its required fields    |

## 14. What this document does not specify

- Inline content and marks inside block nodes → `03-inlines.md`, `04-marks.md`
- The resolution of references and numbering → `05-references.md`
- Citation formatting, citation styles, and punctuation → style profiles
- Inline citations → `03-inlines.md`; parsing BibTeX or LaTeX source into bibliography entries → producers
- Syntax highlighting, code themes, line numbering, and code typography → style profiles
- Table-of-contents entry layout, leader dots, and page numbers → §3.3 and style profiles
- Footnote placement, separators, endnote versus footnote output, and marker typography → style profiles and §11
- Extension details → `06-extensions.md`
- Page breaks and page numbering are defined per section → §2.1.1
- Visual rules: fonts, spacing, page geometry, marker glyphs for unordered lists, and term-description layout for definition lists → style profiles
- Normalization rules → `08-normalization.md`
- Conformance fixtures and the full error code registry → `09-conformance.md`
