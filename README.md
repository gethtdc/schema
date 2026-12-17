# HTDC Schema

The standard, versioned JSON schema for [HTDC](https://htdc.sadgabi20.dev/) documents.

HTDC (*HyperText Document Composition*) Schema defines a semantic document model that can be rendered consistently to print and web from a single source. This repository contains the schema specification, examples, and the `@htdc/schema` package.

## Package

- [`packages/schema`](packages/schema) — source for the published [`@htdc/schema`](https://www.npmjs.com/package/@htdc/schema) package (types and runtime validator)

## Specification

The normative HTDC Schema 1.0 specification is stable and was published on December 16, 2026. It is in [`spec/`](spec), starting with [`00-overview.md`](spec/00-overview.md).

## Examples

Complete sample documents are in [`examples/`](examples). See [`examples/README.md`](examples/README.md) for the index.

## Development

```sh
pnpm install
pnpm run build
```

The package build emits `packages/schema/dist/`.

## License

[MIT](LICENSE)
