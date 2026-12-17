# 04 Marks

**Status:** Stable
**Version:** 1.0
**Published:** December 16, 2026
**Normative:** Yes

---

This document specifies **marks**, the non-structural inline annotations of the HTDC Schema. A mark is carried by an inline node (`03-inlines.md`). On a `text` node it applies to the whole text run; on a `ref`, `citation`, or `footnoteRef` node it applies to the text or marker that node resolves to. Marks never nest and never contain content.

## 1. Mark model

An inline node carries marks in its `marks` array:

```json
{
  "type": "text",
  "value": "HyperText Document Composition",
  "marks": [{ "type": "italic" }]
}
```

Rules:

- `marks` MUST be an array of mark objects (`INVALID_MARKS`).
- Each mark object MUST have a string `type` (`INVALID_MARKS`).
- A mark applies to the entire `value` of its text node, or to the entire resolved text or marker of its `ref`, `citation`, or `footnoteRef` node. To emphasize only part of a run, a producer emits separate inline nodes with different marks.
- Mark order is not significant. `[italic, link]` and `[link, italic]` describe the same set of annotations.
- A mark MUST NOT appear twice on the same inline node. Duplicate marks are valid but SHOULD be removed during normalization (`08-normalization.md`).
- Unknown fields on a mark object MUST be ignored.
- Unknown mark `type` values are invalid in version 1.0 (`UNKNOWN_MARK_TYPE`). A future minor version may add new marks; a consumer built against 1.0 that encounters a mark added by a newer minor SHOULD ignore that mark and continue, rather than reject the document, when the document's `schemaVersion` is a supported major with a newer minor.

An inline node without marks MUST omit `marks` rather than emit an empty array. An empty `marks` array is valid but SHOULD be normalized away.

## 2. Defined marks

Version 1.0 defines exactly six marks: `italic`, `bold`, `code`, `link`, `subscript`, and `superscript`.

### 2.1 `italic`

| Field  | Required | Notes        |
|--------|----------|--------------|
| `type` | Yes      | `"italic"`   |

`italic` requests an italic rendering of the text run. It has no other fields.

The schema records the annotation; it does not decide when italics are appropriate. A style profile defines which uses of italics it permits, prohibits, or requires.

The structural italic of a level 4 heading is a style-profile rule, not an `italic` mark. A heading's contents MUST NOT carry an `italic` mark merely to reproduce that treatment.

```json
{
  "type": "text",
  "value": "p",
  "marks": [{ "type": "italic" }]
}
```

### 2.2 `bold`

| Field  | Required | Notes      |
|--------|----------|------------|
| `type` | Yes      | `"bold"`   |

`bold` requests a bold rendering of the text run. It has no other fields.

The schema defines `bold` for profiles that permit it. A style profile MAY prohibit bold; a document that carries a `bold` mark is still a valid HTDC Doc, and a violation of the profile's rules is not a schema violation.

### 2.3 `code`

| Field  | Required | Notes      |
|--------|----------|------------|
| `type` | Yes      | `"code"`   |

`code` requests a monospaced, literal rendering of the text run. It has no other fields. The text value is still plain text; `code` does not change parsing or introduce verbatim block content.

A style profile that does not cover code or preformatted text MAY prohibit `code` marks; the schema still accepts them.

### 2.4 `link`

| Field  | Required | Notes                                   |
|--------|----------|-----------------------------------------|
| `type` | Yes      | `"link"`                                |
| `href` | **Yes**  | Non-empty URI or URI fragment           |

`link` marks the text run as a hyperlink target.

```json
{
  "type": "text",
  "value": "the HTDC website",
  "marks": [{ "type": "link", "href": "https://htdc.sadgabi20.dev/" }]
}
```

`href` MUST be a non-empty string (`MISSING_LINK_HREF`, `INVALID_LINK_HREF`). The schema does not restrict the URI scheme; a consumer resolves the link according to its output medium. A `link` mark does not create a reference to a document node; document references use the inline `ref` node (`03-inlines.md` §4, `05-references.md`).

Link presentation—color, underline, and any other decoration—is a style-profile concern, not a schema concern. A style profile MAY restrict or forbid those visual treatments.

### 2.5 `subscript`

| Field  | Required | Notes         |
|--------|----------|---------------|
| `type` | Yes      | `"subscript"` |

`subscript` requests a lowered, smaller rendering of the text run, as in a chemical formula or a variable index. It has no other fields.

```json
{
  "type": "text",
  "value": "2",
  "marks": [{ "type": "subscript" }]
}
```

### 2.6 `superscript`

| Field  | Required | Notes           |
|--------|----------|-----------------|
| `type` | Yes      | `"superscript"` |

`superscript` requests a raised, smaller rendering of the text run, as in an exponent, an ordinal suffix, or a trademark notice. It has no other fields.

```json
{
  "type": "text",
  "value": "2",
  "marks": [{ "type": "superscript" }]
}
```

`subscript` and `superscript` are ordinary text marks, not footnote markers. A footnote citation uses the `footnoteRef` inline node (`03-inlines.md` §6), which does not carry a superscript mark. The visual form of a footnote marker is chosen by the style profile.

## 3. Combining marks

An inline node MAY carry more than one mark. Marks are independent annotations, not a nested structure, so any combination of the defined marks is syntactically valid:

```json
{
  "type": "text",
  "value": "see also",
  "marks": [
    { "type": "italic" },
    { "type": "link", "href": "#appendix" }
  ]
}
```

A combination is only a profile violation if the target profile forbids one of the marks. For example, a profile that forbids bold would make `[italic, bold]` invalid under that profile; the schema does not encode profile-specific combinations.

`subscript` and `superscript` are the exception: an inline node MUST NOT carry both, because a run cannot be raised and lowered at the same time (`INVALID_MARKS`). Each remains combinable with any other mark, such as `[italic, subscript]` or `[superscript, link]`.

## 4. Marks and block treatment

Marks affect only the text run that carries them, or the text or marker resolved by the `ref`, `citation`, or `footnoteRef` that carries them. They MUST NOT change the structural type of the containing block, create a new block, or alter heading levels, list nesting, or page-break behavior.

A mark MUST NOT be used to simulate a structural element. In particular, `bold` MUST NOT be used in place of a heading, and `italic` MUST NOT be used in place of a blockquote. Visual emphasis must not simulate a structural level that the document does not contain.

## 5. Validation and error codes

The following error codes are produced during mark validation. They are part of the public API of this specification and MUST NOT change without a major version bump. Each error carries a JSON Pointer in `path` identifying the offending location.

| Code                  | Condition                                              |
|-----------------------|--------------------------------------------------------|
| `INVALID_MARKS`       | `marks` is not an array, or an element is not an object with a string `type`, or both `subscript` and `superscript` appear on one inline node |
| `UNKNOWN_MARK_TYPE`   | A mark's `type` is not defined by this version          |
| `MISSING_LINK_HREF`   | A `link` mark has no `href`                             |
| `INVALID_LINK_HREF`   | A `link` mark's `href` is not a non-empty string        |

## 6. What this document does not specify

- Inline text and inline node positions → `03-inlines.md`
- Block node types → `02-blocks.md`
- Which marks a given profile permits → style profiles
- Normalization of text and marks → `08-normalization.md`
- Conformance fixtures and the full error code registry → `09-conformance.md`
