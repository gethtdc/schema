# 03 Inline Nodes

**Status:** Stable
**Version:** 1.0
**Published:** December 16, 2026
**Normative:** Yes

---

This document specifies the **inline nodes** of the HTDC Schema. Inline nodes carry or resolve the text of a block and occur only inside blocks that accept inline content. With the exception of `lineBreak`, which is also a flow node, they do not occupy the document flow, and no inline node can contain block nodes.

Version 1.0 defines five inline nodes: `text`, which carries literal text; `lineBreak`, which breaks a line within the owning block; `ref`, which points to a block node and resolves to text at render time; `citation`, which points to bibliography entries and resolves to a citation string at render time; and `footnoteRef`, which points to a footnote definition and resolves to a footnote marker at render time.

Marks (italic, bold, code, link, subscript, and superscript) are specified in `04-marks.md`. Reference targets and resolution are specified in `05-references.md`. Bibliography entries and citation keys are specified in `02-blocks.md` §8.

## 1. Inline content model

**Inline content** is an ordered array of inline nodes. The blocks that accept inline content are:

| Parent     | Inline field | Notes                                      |
|------------|--------------|--------------------------------------------|
| `heading1`–`heading4`  | `contents`   | Non-empty; the heading text                |
| `paragraph`        | `contents`   | May be empty                               |
| `listItem`     | `contents`   | Leading inline text, then flow block nodes  |
| `figure`   | `caption`    | Optional caption                           |
| `table`    | `caption`    | Optional table caption                     |
| `tableOfContents` | `title` | Optional list title                       |
| `tableHeaderCell`, `tableDataCell` | `contents`   | Leading inline content, then flow block nodes; may be empty |

Inline nodes are rendered in array order. Concatenating their rendered text produces the text of the owning block, with marks applied per inline node. A `lineBreak` contributes a line break rather than text.

Inline content MUST NOT contain a block node. A `list`, `paragraph`, `image`, heading, or any other block node in an inline position is invalid (`INVALID_INLINE_CONTENT`). The `contents` of a `listItem` or a table cell is a mixed container and is not itself an inline position; its leading inline run is validated as inline content and its flow block nodes are validated as blocks.

Whether an inline array may be empty is determined by the owning block. A heading requires non-empty content; a paragraph may be empty; a table cell may be empty; a `listItem` requires non-whitespace leading text, a resolving `ref`, `citation`, or `footnoteRef`, or at least one flow block node. Those rules are defined in `02-blocks.md` and prevail over any general statement in this document.

## 2. Common inline shape

Every inline node is a JSON object with a string `type`. Inline nodes that render text also accept a `marks` array:

| Field   | Type     | Required | Purpose                          |
|---------|----------|----------|----------------------------------|
| `type`  | `string` | **Yes**  | Discriminator; identifies the node |
| `marks` | `array`  | No       | Marks applied to the node        |

`marks` is a flat array of mark objects, specified in `04-marks.md`. When a node carries no marks, `marks` MUST be omitted rather than emitted as an empty array. An empty `marks` array is valid but SHOULD be normalized away. The inline `lineBreak` node has no text to annotate and does not define `marks`; a `marks` field on it has no meaning and is ignored.

Unknown fields on an inline node MUST be ignored, so that a future minor version can add an optional field without invalidating existing documents.

## 3. Text and line breaks

### 3.1 `text`

`text` carries a run of document text.

```json
{
  "type": "text",
  "value": "This part is italic. ",
  "marks": [{ "type": "italic" }]
}
```

| Field   | Type     | Required | Notes                                  |
|---------|----------|----------|----------------------------------------|
| `value` | `string` | **Yes**  | The text run, verbatim                 |
| `marks` | `array`  | No       | Marks applied to the whole text run    |

`value` MUST be a string. It MAY be empty, but an empty text node contributes nothing and SHOULD be removed during normalization (`08-normalization.md`).

Adjacent text nodes with identical marks SHOULD be merged into a single node. This is a normalization rule, not a validity rule: a document with adjacent mergeable text nodes is still valid.

`value` is plain Unicode text. It is not markup, is not interpreted as HTML, Markdown, or any other syntax, and MUST be rendered literally. A producer that needs a hard line break uses the inline `lineBreak` node (`§3.2`) rather than a newline inside `value`. Between blocks, the flow `lineBreak` node is specified in `02-blocks.md` §10.1.

### 3.2 `lineBreak`

`lineBreak` is an explicit line break. It is the one node type valid in both inline and flow positions: in an inline position it breaks the line inside its owning block without ending the block, and in a flow position it separates adjacent blocks. The flow position is specified in `02-blocks.md` §10.1.

```json
{
  "type": "paragraph",
  "contents": [
    { "type": "text", "value": "First line." },
    { "type": "lineBreak" },
    { "type": "text", "value": "Second line of the same paragraph." }
  ]
}
```

| Field          | Required | Notes                    |
|----------------|----------|--------------------------|
| `config.count` | No       | Integer ≥ 1; default `1` |

`config.count: 2` represents two consecutive line breaks. The field has the same meaning in both positions. Producers SHOULD use paragraph boundaries instead of runs of `lineBreak` nodes to separate prose blocks, and SHOULD use `config.count` rather than repeated nodes for multiple consecutive breaks.

An inline `lineBreak` produces no text, creates no ID, and is not a reference target. Because it produces no text, it does not define marks. In a `listItem` or table cell, a `lineBreak` before the first flow block belongs to the leading inline run; a `lineBreak` after a flow block is a flow node.

## 4. `ref`

`ref` is an inline cross-reference to a block node. It is an inline node, so it may appear wherever inline content is allowed. Its text is computed at render time and is never stored in a `value` field.

```json
{
  "type": "ref",
  "target": "fig-arch",
  "format": "label"
}
```

| Field    | Type     | Required | Notes                                                    |
|----------|----------|----------|----------------------------------------------------------|
| `target` | `string` | **Yes**  | ID of a referenceable block; no `#` prefix               |
| `format` | `string` | No       | `"label"` (default), `"number"`, or `"title"`            |
| `marks`  | `array`  | No       | Marks applied to the resolved text                       |

`target` MUST match the ID syntax in `02-blocks.md` §1.2 and MUST resolve to a referenceable block in the same document. Forward references are allowed. Only sections, headings, figures, and tables are referenceable in version 1.0. The full target list, resolution rules, and error codes are in `05-references.md`.

A `ref` does not create an ID and does not carry literal text. A consumer MUST resolve every reference to text; it MUST NOT treat the `target` value as display text.

## 5. `citation`

`citation` is an inline citation of one or more bibliography entries. It is an inline node, so it may appear wherever inline content is allowed. Its text is computed at render time and is never stored in a `value` field.

```json
{
  "type": "citation",
  "keys": ["knuth1984", "lamport1994"],
  "format": "numeric"
}
```

| Field    | Type     | Required | Notes                                                  |
|----------|----------|----------|--------------------------------------------------------|
| `keys`   | `array`  | **Yes**  | Non-empty array of bibliography entry keys             |
| `format` | `string` | No       | `"numeric"` (default), `"author-year"`, or `"key"`     |
| `marks`  | `array`  | No       | Marks applied to the resolved text                     |

`keys` MUST contain at least one string. Each key MUST match the bibliography key syntax in `02-blocks.md` §8.2 and MUST resolve to a `bibliographyEntry` in the same document. Forward citations are allowed. Keys are case-sensitive and document-scoped: an entry may be cited from anywhere, and no two entries may share a key.

`format` selects how the cited entries resolve:

| Value           | Result                                                              | Example          |
|-----------------|---------------------------------------------------------------------|------------------|
| `"numeric"`     | The entry's 1-based position across all bibliography entries in document order | `[1]`, `[1, 3]` |
| `"author-year"` | The entry's author or editor and year                               | `Knuth 1984`     |
| `"key"`         | The entry's citation key                                            | `knuth1984`      |

Exact punctuation, conjunctions, brackets, and localization are style-profile concerns. If the requested information is unavailable, a consumer falls back in this order: `"author-year"` to numeric to key; `"numeric"` to key; `"key"` always resolves. A consumer MUST NOT leave a citation unresolved in output.

A `citation` does not create an ID and is not a `ref` target. A consumer MUST NOT treat the `keys` values as display text unless `format` is `"key"`.

## 6. `footnoteRef`

`footnoteRef` is an inline marker that attaches a footnote to a position in the text. It points to a `footnote` block node by ID; the note's content lives in that definition (`02-blocks.md` §11).

```json
{
  "type": "footnoteRef",
  "target": "fn-proof"
}
```

| Field    | Type     | Required | Notes                                              |
|----------|----------|----------|----------------------------------------------------|
| `target` | `string` | **Yes**  | ID of a `footnote`; no `#` prefix                  |
| `marks`  | `array`  | No       | Marks applied to the resolved marker               |

`target` MUST match the ID syntax in `02-blocks.md` §1.2 and MUST resolve to a `footnote` in the same document. Forward references are allowed: the definition may appear after the marker. A target that names any other block type is invalid (`INVALID_FOOTNOTE_REF_TARGET`).

The resolved text is the footnote's number, computed by the consumer from the order of first references (`02-blocks.md` §11.2). The marker's visual form and the placement of the note text are style-profile concerns. A `footnoteRef` does not create an ID, does not store the note text, and is not a `ref` target. A footnote definition is not a `ref` target either; use `footnoteRef` for footnotes and `ref` for sections, headings, figures, and tables.

## 7. Where inline nodes may appear

Inline nodes MAY appear only in the fields listed in §1:

- `heading1`, `heading2`, `heading3`, and `heading4` `contents`
- `paragraph` `contents`
- `listItem` `contents`, before the first flow block node (this is the term in a definition list)
- `figure` `caption`
- `table` `caption`
- `tableOfContents` `title`
- `tableHeaderCell` and `tableDataCell` `contents`, before the first flow block node

Inline nodes MUST NOT appear at the top level of `root`, inside `section`, `abstract`, `blockquote`, or `figure` `contents`, inside a `tableHead`, `tableBody`, `tableFoot`, or `tableRow`, or as the `contents` of a `list` or `table`. Such a placement is invalid (`INVALID_NODE_POSITION`).

A `listItem` and a table cell are mixed containers: their inline text comes first, and flow block nodes follow. An inline node that appears after a flow block node is invalid (`INVALID_ITEM_CONTENT` for a `listItem`, `INVALID_CELL_CONTENT` for a cell). In a definition list, the leading inline run is the term and the flow blocks are the description; both are required, and an item that lacks either is invalid (`INVALID_ITEM_CONTENT`).

## 8. Validation and error codes

The following error codes are produced during inline validation. They are part of the public API of this specification and MUST NOT change without a major version bump. Each error carries a JSON Pointer in `path` identifying the offending location.

| Code                     | Condition                                              |
|--------------------------|--------------------------------------------------------|
| `UNKNOWN_INLINE_TYPE`    | An inline node's `type` is not defined by this version  |
| `MISSING_TEXT_VALUE`     | A `text` node has no `value`, or `value` is not a string |
| `INVALID_INLINE_CONTENT` | A block node appears in an inline position             |
| `INVALID_NODE_POSITION`  | An inline node appears outside a permitted parent      |
| `INVALID_ITEM_CONTENT`   | An inline node follows a block, a restricted node appears, or a definition-list term or description is missing, inside a `listItem` |
| `INVALID_MARKS`          | `marks` is not an array of mark objects                |
| `INVALID_REF_TARGET`     | A `ref` target is missing, malformed, unresolved, or not referenceable |
| `INVALID_REF_FORMAT`     | A `ref` `format` is present and is not `"label"`, `"number"`, or `"title"` |
| `INVALID_CITATION`       | A `citation` has missing, empty, or malformed `keys`    |
| `INVALID_CITATION_FORMAT` | A `citation` `format` is present and is not `"numeric"`, `"author-year"`, or `"key"` |
| `UNRESOLVED_CITATION`    | A `citation` key does not resolve to a bibliography entry |
| `INVALID_FOOTNOTE_REF_TARGET` | A `footnoteRef` `target` is missing, malformed, unresolved, or not a `footnote` |
| `INVALID_CONFIG`         | An inline `lineBreak` `config` is not an object, or `config.count` is not an integer ≥ 1 |

`INVALID_MARKS` and the mark-specific codes are defined in `04-marks.md`. `INVALID_NODE_POSITION` and `INVALID_ITEM_CONTENT` are shared with `02-blocks.md`. `INVALID_REF_TARGET` and `INVALID_REF_FORMAT` are defined in `05-references.md`. `UNRESOLVED_CITATION` is resolved against the bibliography keys defined in `02-blocks.md` §8.2. `INVALID_FOOTNOTE` is defined in `02-blocks.md` §13. `INVALID_CONFIG` is shared with `02-blocks.md` §13.

## 9. What this document does not specify

- Block node types and their contents → `02-blocks.md`
- Mark types and their behavior → `04-marks.md`
- Reference targets and resolution → `05-references.md`
- Bibliography entry types, fields, and keys → `02-blocks.md` §8
- Footnote contents, numbering, and placement → `02-blocks.md` §11
- Citation punctuation, styles, and rendering → style profiles
- Line-break typography, such as line height and spacing → style profiles
- Normalization of text and marks → `08-normalization.md`
- Conformance fixtures and the full error code registry → `09-conformance.md`
