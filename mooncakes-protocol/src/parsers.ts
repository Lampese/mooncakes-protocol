import type {
  Loc,
  TypePath,
  Stype,
  MetaInfo,
  Resource,
  ResourceKind,
  ModuleResources,
  PackageResources,
  RootPackageResources,
  ValueDoc,
  ImplDoc,
  TypeDoc,
  TraitDoc,
  TypeAliasDoc,
  ErrorDoc,
  MiscDoc,
  PackageData,
  ImplIndex,
  TraitIndex,
  TypeIndex,
  MiscIndex,
  PackageIndex,
  IndexNode,
  ModuleIndex,
} from './types.js';

// ============================================================================
// Helper Functions
// ============================================================================

/** Parse error */
export class ParseError extends Error {
  constructor(message: string, public readonly data?: unknown) {
    super(message);
    this.name = 'ParseError';
  }
}

/** Ensure value is defined */
function assertDefined<T>(value: T | undefined | null, message: string): T {
  if (value === undefined || value === null) {
    throw new ParseError(message);
  }
  return value;
}

/** Ensure value is string */
function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new ParseError(`Expected string for ${field}, got ${typeof value}`);
  }
  return value;
}

/** Ensure value is number */
function assertNumber(value: unknown, field: string): number {
  if (typeof value !== 'number') {
    throw new ParseError(`Expected number for ${field}, got ${typeof value}`);
  }
  return value;
}

/** Ensure value is array */
function assertArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new ParseError(`Expected array for ${field}, got ${typeof value}`);
  }
  return value;
}

/** Ensure value is object */
function assertObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ParseError(`Expected object for ${field}, got ${typeof value}`);
  }
  return value as Record<string, unknown>;
}

// ============================================================================
// Basic Parsers
// ============================================================================

/** Parse location */
export function parseLoc(data: unknown): Loc {
  const obj = assertObject(data, 'Loc');
  return {
    path: assertString(obj.path, 'Loc.path'),
    file: assertString(obj.file, 'Loc.file'),
    line: assertNumber(obj.line, 'Loc.line'),
    column: assertNumber(obj.column, 'Loc.column'),
  };
}

/** Parse type path */
export function parseTypePath(data: unknown): TypePath {
  const obj = assertObject(data, 'TypePath');
  return {
    path: assertString(obj.path, 'TypePath.path'),
    name: assertString(obj.name, 'TypePath.name'),
  };
}

/** Parse semantic type */
export function parseStype(data: unknown): Stype {
  const obj = assertObject(data, 'Stype');
  const kind = obj.kind;

  if (kind === 'constr') {
    return {
      kind: 'constr',
      constructor: parseTypePath(obj.constructor),
      arguments: assertArray(obj.arguments, 'Stype.arguments').map(parseStype),
    };
  }

  if (kind === 'arrow') {
    return {
      kind: 'arrow',
      parameters: assertArray(obj.parameters, 'Stype.parameters').map(parseStype),
      return_type: parseStype(obj.return_type),
      error_type: obj.error_type ? parseStype(obj.error_type) : undefined,
      is_async: Boolean(obj.is_async),
    };
  }

  if (kind === 'param') {
    return {
      kind: 'param',
      name: assertString(obj.name, 'Stype.name'),
    };
  }

  // Simple type path (no kind field, but has path and name)
  if (typeof obj.path === 'string' && typeof obj.name === 'string') {
    return {
      kind: 'path',
      path: obj.path,
      name: obj.name,
    };
  }

  throw new ParseError('Invalid Stype', data);
}

// ============================================================================
// Meta Info Parser
// ============================================================================

/** Normalize repository URL */
function normalizeRepoUrl(url: string): string {
  if (url.startsWith('https://') || url.startsWith('http://')) {
    return url;
  }
  if (url.startsWith('git@') && url.includes(':')) {
    return url;
  }
  return 'https://' + url;
}

/** Parse meta info */
export function parseMetaInfo(data: unknown): MetaInfo {
  const obj = assertObject(data, 'MetaInfo');
  
  const name = assertString(obj.name, 'MetaInfo.name');
  const author = name.split('/')[0] || '';
  
  const deps: [string, string][] = [];
  if (obj.deps && typeof obj.deps === 'object' && !Array.isArray(obj.deps)) {
    for (const [key, value] of Object.entries(obj.deps)) {
      if (typeof value === 'string') {
        deps.push([key, value]);
      }
    }
  }

  return {
    name,
    author,
    version: typeof obj.version === 'string' ? obj.version : '',
    license: typeof obj.license === 'string' ? obj.license : undefined,
    keywords: Array.isArray(obj.keywords) 
      ? obj.keywords.filter((k): k is string => typeof k === 'string')
      : [],
    description: typeof obj.description === 'string' ? obj.description : undefined,
    repository: typeof obj.repository === 'string' 
      ? normalizeRepoUrl(obj.repository) 
      : undefined,
    deps,
  };
}

// ============================================================================
// Resource Parsers
// ============================================================================

/** Parse module resources */
function parseModuleResources(data: Record<string, unknown>): ModuleResources {
  return {
    kind: 'module',
    meta_info: parseMetaInfo(data.meta_info),
    module_index_path: assertString(data.module_index, 'module_index'),
  };
}

/** Parse package resources */
function parsePackageResources(data: Record<string, unknown>): PackageResources {
  const sourceFiles = assertArray(data.source_files, 'source_files');
  return {
    kind: 'package',
    package_data_path: assertString(data.package_data, 'package_data'),
    source_files: sourceFiles.map((f, i) => assertString(f, `source_files[${i}]`)),
    module_path: assertString(data.module_path, 'module_path'),
  };
}

/** Parse root package resources */
function parseRootPackageResources(data: Record<string, unknown>): RootPackageResources {
  const sourceFiles = assertArray(data.source_files, 'source_files');
  return {
    kind: 'module_and_package',
    meta_info: parseMetaInfo(data.meta_info),
    module_index_path: assertString(data.module_index, 'module_index'),
    package_data_path: assertString(data.package_data, 'package_data'),
    source_files: sourceFiles.map((f, i) => assertString(f, `source_files[${i}]`)),
  };
}

/** Parse resource kind */
function parseResourceKind(kind: string, data: Record<string, unknown>): ResourceKind {
  switch (kind) {
    case 'module':
      return parseModuleResources(data);
    case 'package':
      return parsePackageResources(data);
    case 'module_and_package':
      return parseRootPackageResources(data);
    default:
      throw new ParseError(`Unknown resource kind: ${kind}`);
  }
}

/** Parse resource */
export function parseResource(data: unknown): Resource {
  const obj = assertObject(data, 'Resource');
  const kind = assertString(obj.kind, 'Resource.kind');
  const readmeContent = assertString(obj.readme_content, 'Resource.readme_content');

  return {
    readme_content: readmeContent,
    kind: parseResourceKind(kind, obj),
  };
}

// ============================================================================
// Documentation Parsers
// ============================================================================

/** Parse value documentation */
export function parseValueDoc(data: unknown): ValueDoc {
  const obj = assertObject(data, 'ValueDoc');
  return {
    name: assertString(obj.name, 'ValueDoc.name'),
    docstring: assertString(obj.docstring, 'ValueDoc.docstring'),
    signature: assertString(obj.signature, 'ValueDoc.signature'),
    loc: parseLoc(obj.loc),
  };
}

/** Parse implementation documentation */
export function parseImplDoc(data: unknown): ImplDoc {
  const obj = assertObject(data, 'ImplDoc');
  return {
    self: parseStype(obj.self),
    trait: parseTypePath(obj.trait),
    methods: assertArray(obj.methods, 'ImplDoc.methods').map(parseValueDoc),
  };
}

/** Parse type documentation */
export function parseTypeDoc(data: unknown): TypeDoc {
  const obj = assertObject(data, 'TypeDoc');
  return {
    name: assertString(obj.name, 'TypeDoc.name'),
    docstring: assertString(obj.docstring, 'TypeDoc.docstring'),
    signature: assertString(obj.signature, 'TypeDoc.signature'),
    loc: parseLoc(obj.loc),
    methods: assertArray(obj.methods, 'TypeDoc.methods').map(parseValueDoc),
    impls: assertArray(obj.impls, 'TypeDoc.impls').map(parseImplDoc),
  };
}

/** Parse miscellaneous documentation */
export function parseMiscDoc(data: unknown): MiscDoc {
  const obj = assertObject(data, 'MiscDoc');
  return {
    name: assertString(obj.name, 'MiscDoc.name'),
    impls: assertArray(obj.impls, 'MiscDoc.impls').map(parseImplDoc),
    methods: assertArray(obj.methods, 'MiscDoc.methods').map(parseValueDoc),
  };
}

/** Parse trait documentation */
export function parseTraitDoc(data: unknown): TraitDoc {
  const obj = assertObject(data, 'TraitDoc');
  return {
    name: assertString(obj.name, 'TraitDoc.name'),
    docstring: assertString(obj.docstring, 'TraitDoc.docstring'),
    signature: assertString(obj.signature, 'TraitDoc.signature'),
    loc: parseLoc(obj.loc),
    impls: assertArray(obj.impls, 'TraitDoc.impls').map(parseImplDoc),
    object_type_info: obj.object_type_info ? parseMiscDoc(obj.object_type_info) : undefined,
  };
}

/** Parse type alias documentation */
export function parseTypeAliasDoc(data: unknown): TypeAliasDoc {
  const obj = assertObject(data, 'TypeAliasDoc');
  return {
    name: assertString(obj.name, 'TypeAliasDoc.name'),
    docstring: assertString(obj.docstring, 'TypeAliasDoc.docstring'),
    signature: assertString(obj.signature, 'TypeAliasDoc.signature'),
    loc: parseLoc(obj.loc),
  };
}

/** Parse error documentation */
export function parseErrorDoc(data: unknown): ErrorDoc {
  const obj = assertObject(data, 'ErrorDoc');
  return {
    name: assertString(obj.name, 'ErrorDoc.name'),
    docstring: assertString(obj.docstring, 'ErrorDoc.docstring'),
    signature: assertString(obj.signature, 'ErrorDoc.signature'),
    loc: parseLoc(obj.loc),
    impls: Array.isArray(obj.impls) ? obj.impls.map(parseImplDoc) : [],
  };
}

/** Parse package data */
export function parsePackageData(data: unknown): PackageData {
  const obj = assertObject(data, 'PackageData');
  return {
    name: assertString(obj.name, 'PackageData.name'),
    types: assertArray(obj.types, 'PackageData.types').map(parseTypeDoc),
    traits: assertArray(obj.traits, 'PackageData.traits').map(parseTraitDoc),
    typealias: assertArray(obj.typealias, 'PackageData.typealias').map(parseTypeAliasDoc),
    errors: Array.isArray(obj.errors) ? obj.errors.map(parseErrorDoc) : [],
    values: assertArray(obj.values, 'PackageData.values').map(parseValueDoc),
    misc: assertArray(obj.misc, 'PackageData.misc').map(parseMiscDoc),
  };
}

// ============================================================================
// Index Parsers
// ============================================================================

/** Parse implementation index */
export function parseImplIndex(data: unknown): ImplIndex {
  const obj = assertObject(data, 'ImplIndex');
  return {
    self: parseStype(obj.self),
    trait: parseTypePath(obj.trait),
    methods: assertArray(obj.methods, 'ImplIndex.methods').map(
      (m, i) => assertString(m, `ImplIndex.methods[${i}]`)
    ),
  };
}

/** Parse trait index */
export function parseTraitIndex(data: unknown): TraitIndex {
  const obj = assertObject(data, 'TraitIndex');
  return {
    name: assertString(obj.name, 'TraitIndex.name'),
    impls: assertArray(obj.impls, 'TraitIndex.impls').map(parseImplIndex),
  };
}

/** Parse type index */
export function parseTypeIndex(data: unknown): TypeIndex {
  const obj = assertObject(data, 'TypeIndex');
  return {
    name: assertString(obj.name, 'TypeIndex.name'),
    impls: assertArray(obj.impls, 'TypeIndex.impls').map(parseImplIndex),
    methods: assertArray(obj.methods, 'TypeIndex.methods').map(
      (m, i) => assertString(m, `TypeIndex.methods[${i}]`)
    ),
  };
}

/** Parse miscellaneous index */
export function parseMiscIndex(data: unknown): MiscIndex {
  const obj = assertObject(data, 'MiscIndex');
  return {
    name: assertString(obj.name, 'MiscIndex.name'),
    impls: assertArray(obj.impls, 'MiscIndex.impls').map(parseImplIndex),
    methods: assertArray(obj.methods, 'MiscIndex.methods').map(
      (m, i) => assertString(m, `MiscIndex.methods[${i}]`)
    ),
  };
}

/** Parse package index */
export function parsePackageIndex(data: unknown): PackageIndex {
  const obj = assertObject(data, 'PackageIndex');
  return {
    path: assertString(obj.path, 'PackageIndex.path'),
    traits: assertArray(obj.traits, 'PackageIndex.traits').map(parseTraitIndex),
    types: assertArray(obj.types, 'PackageIndex.types').map(parseTypeIndex),
    typealias: assertArray(obj.typealias, 'PackageIndex.typealias').map(
      (t, i) => assertString(t, `PackageIndex.typealias[${i}]`)
    ),
    values: assertArray(obj.values, 'PackageIndex.values').map(
      (v, i) => assertString(v, `PackageIndex.values[${i}]`)
    ),
    misc: assertArray(obj.misc, 'PackageIndex.misc').map(parseMiscIndex),
  };
}

/** Parse index node */
export function parseIndexNode(data: unknown): IndexNode {
  const obj = assertObject(data, 'IndexNode');
  return {
    name: assertString(obj.name, 'IndexNode.name'),
    package: obj.package && obj.package !== null 
      ? parsePackageIndex(obj.package) 
      : null,
    childs: assertArray(obj.childs, 'IndexNode.childs').map(parseIndexNode),
  };
}

/** Parse module index */
export function parseModuleIndex(data: unknown): ModuleIndex {
  return parseIndexNode(data);
}
