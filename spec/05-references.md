# 05 References

**Status:** Stable
**Version:** 1.0
**Published:** December 16, 2026
**Normative:** Yes

---

This document specifies **inline references**: the `ref` inline node, which points to a block node by ID and asks a consumer to render text derived from that target at render time. A reference is not a hyperlink. Links are marks (`04-marks.md`) that identify a resource; references target document objects by ID.

Reference text is never stored in the document. The schema records the target and the kind of text requested, and the consumer resolves the rest.

## 1. Reference model

A reference is an inline node:

```json
{
  "type": "ref",
  "target": "fig-arch",
  "format": "label"
}
```

| Field    | Type     | Required | Purpose                                              |
|----------|----------|----------|------------------------------------------------------|
| `type`   | `string` | **Yes**  | `"ref"`                                              |
| `target` | `string` | **Yes**  | ID of a referenceable block                          |
| `format` | `string` | No       | Kind of text to render; default `"label"`; see §3    |
| `marks`  | `array`  | No       | Marks applied to the resolved text (`04-marks.md`)   |

`target` is a document ID, not a URI, not a path, and not prefixed with `#`. It MUST match the ID syntax in `02-blocks.md` §1.2 and MUST resolve to a block node in the same document. Forward references are allowed: a `ref` may point to a node that appears later in the document.

A `ref` does not create an ID, does not change the target, and does not store rendered text. It is an inline node and may appear wherever inline content is allowed (`03-inlines.md` §7).

Footnote definitions are not `ref` targets. A `footnote` is targeted by a `footnoteRef` marker instead (`03-inlines.md` §6).

Unknown fields on a `ref` node MUST be ignored.

## 2. Referenceable targets

Only block nodes with a stable identity and a defined reference text may be targeted in version 1.0:

| Target type        | Title                                              | Number                                      | Label                                   |
|--------------------|----------------------------------------------------|---------------------------------------------|-----------------------------------------|
| `heading1`–`heading4` | The text of its `contents`                      | Its computed heading number when numbered   | `"Section"`                             |
| `section`          | The text of its leading heading, if its first child is a heading | The number of that heading when numbered | `"Section"`                             |
| `figure`           | The text of its `caption`, if present              | Its computed figure number when numbered    | `config.label`, default `"Figure"`      |
| `table`            | The text of its `caption`, if present              | Its computed table number when numbered     | `config.label`, default `"Table"`       |

No other block type is referenceable in version 1.0. Targeting a paragraph, list, code block, footnote, image, table cell, extension, bibliography, or bibliography entry is invalid (`INVALID_REF_TARGET`).

A section without a leading heading has neither a title nor a number. A figure or table without a caption has no title. A target with `config.numbered: false` has no number. These absences do not make the document invalid; they affect how the requested format resolves (§3).

Numbering defaults are those of the target node. Headings use the defaults in `02-blocks.md` §3.1: `heading1`, `heading2`, and `heading3` are numbered by default, and `heading4` is not. Figures and tables are numbered by default. The schema stores no number; it is computed from document order and the enclosing context at render time.

## 3. Resolution

`format` selects the information to render. The consumer resolves it from the target; the document stores no text. The defined values are:

| Value      | Primary result                                                            | Example                 |
|------------|---------------------------------------------------------------------------|-------------------------|
| `"label"`  | The target's label and number                                             | `Figure 1`, `Section 2.1` |
| `"number"` | The target's number only                                                  | `1`, `2.1`              |
| `"title"`  | The target's title or caption text, without a label or number             | `System architecture`   |

The default is `"label"`. A label and a number are separated by a single space; typography, capitalization, localization, and punctuation remain style-profile concerns. A style profile MAY replace the labels in §2, for example by using "Fig." or a localized word for "Section".

If the primary result is unavailable, resolution falls back in this order:

| `format`   | Primary     | First fallback   | Second fallback |
|------------|-------------|------------------|-----------------|
| `"label"`  | Label + number | Title         | Target ID       |
| `"number"` | Number      | Title            | Target ID       |
| `"title"`  | Title       | Label + number   | Target ID       |

The target ID fallback guarantees that a reference always resolves to text. It also makes an unusable reference visible rather than silently dropping it. A consumer MUST NOT leave a reference unresolved in output.

Resolution produces plain text. The target's own marks are not copied to the reference; the `marks` of the `ref` node apply to the entire resolved text. If a title or caption contains inline nodes, their text is resolved in order, including any nested references.

Reference cycles are invalid. A consumer that detects a cycle MUST report it rather than recurse forever.

## 4. Validation and error codes

The following error codes are produced during reference validation. They are part of the public API of this specification and MUST NOT change without a major version bump. Each error carries a JSON Pointer in `path` identifying the offending location.

| Code                  | Condition                                                                 |
|-----------------------|---------------------------------------------------------------------------|
| `INVALID_REF_TARGET`  | `target` is missing, is not a string, does not match the ID syntax, does not resolve in the document, or resolves to a non-referenceable block |
| `INVALID_REF_FORMAT`  | `format` is present and is not `"label"`, `"number"`, or `"title"`        |

Target resolution is document-wide and happens after the tree has been read, so forward references are valid. A reference to a duplicate ID resolves to the first declaration of that ID, consistent with `DUPLICATE_ID`.

## 5. What this document does not specify

- Inline node model and positions → `03-inlines.md`
- Mark behavior on resolved reference text → `04-marks.md`
- Heading, figure, and table numbering algorithms → `02-blocks.md` and style profiles
- The visual wording, capitalization, and localization of labels → style profiles
- Reference cycles beyond the requirement in §3, and normalization of resolved output → `08-normalization.md`
- Footnote markers and footnote numbering → `03-inlines.md` §6 and `02-blocks.md` §11
- Conformance fixtures and the full error code registry → `09-conformance.md`
