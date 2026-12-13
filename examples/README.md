# Examples

Each file in this directory is a complete HTDC Doc that conforms to **HTDC Schema 1.0**. They are plain JSON and can be read by any JSON parser; they contain no presentation data and no markup for any particular authoring tool.

| File              | Demonstrates                                                        |
|-------------------|---------------------------------------------------------------------|
| `minimal.json`    | The smallest useful document: metadata plus one paragraph           |
| `article.json`    | A full paper: abstract, sections, headings, figures, blockquote, marks, link, and screen-only content |
| `code-block.json` | A `codeBlock` with verbatim whitespace, an assigned language, and a listing wrapped in a numbered figure |
| `rich-containers.json` | Flow block content inside list items and table cells: paragraphs, code blocks, and nested lists after optional leading inline text |
| `footnotes.json` | Footnote markers in paragraphs, lists, and a table cell, with forward references, a repeated reference, and multi-block note content |
| `definition-lists.json` | Definition lists: a required term as leading inline content, a required description as flow block content, marks on terms, and rich description content |
| `lists.json`      | Unordered, ordered, nested, mixed, and hierarchically numbered lists |
| `tables.json`     | HTML-style tables: caption, row groups, rows, header and data cells, scope, colspan, and rowspan |
| `pagination.json` | Section pagination: new-page, continuous, and odd-page breaks, counter restarts, Roman and decimal formats, and hidden page numbers |
| `table-of-contents.json` | A generated table of contents with inline title content, a custom depth that includes level 4 headings, and body and appendix headings resolved at render time |
| `references.json` | Inline `ref` nodes: section, heading, figure, and table targets, `label`, `number`, and `title` formats, marks on resolved text, forward references, and references inside list items |
| `bibliography.json` | A `bibliography` block: BibTeX entry types and field names stored as plain JSON strings, plus `citation` nodes that resolve forward to entries by key |
| `marks.json`      | `italic`, `bold`, `code`, `link`, `subscript`, `superscript`, combinations, inline and flow `lineBreak`, and `thematicBreak` |
| `extensions.json` | Namespaced `extension` nodes and `config.screenOnly`                      |

The examples are illustrative, not normative. The specification in [`../spec`](../spec) is the authority for what each construct means and which constraints it must satisfy.

## Checking the JSON

Any JSON parser can confirm that an example is well-formed:

```sh
node -e "JSON.parse(require('node:fs').readFileSync('examples/article.json', 'utf8'))"
```

Schema conformance is a separate check. A conforming validator applies the rules in the `spec/` documents and reports the error codes defined there.
