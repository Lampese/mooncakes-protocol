// ============================================================================
// Location
// ============================================================================

/** Source code location */
export interface Loc {
  /** Package path */
  path: string;
  /** File name */
  file: string;
  /** Line number */
  line: number;
  /** Column number */
  column: number;
}

// ============================================================================
// Type Path
// ============================================================================

/** Type path, represents fully qualified name */
export interface TypePath {
  /** Package path */
  path: string;
  /** Type name */
  name: string;
}

/** Semantic type, represents complete type information */
export type Stype =
  | StypeConstr
  | StypeArrow
  | StypeParam
  | StypePath;

/** Constructor type, e.g. Array[Int] */
export interface StypeConstr {
  kind: 'constr';
  /** Constructor type path */
  constructor: TypePath;
  /** Type arguments */
  arguments: Stype[];
}

/** Arrow/function type */
export interface StypeArrow {
  kind: 'arrow';
  /** Parameter types */
  parameters: Stype[];
  /** Return type */
  return_type: Stype;
  /** Error type (optional) */
  error_type?: Stype;
  /** Whether async */
  is_async: boolean;
}

/** Type parameter, e.g. T */
export interface StypeParam {
  kind: 'param';
  /** Parameter name */
  name: string;
}

/** Simple type path */
export interface StypePath {
  kind: 'path';
  /** Package path */
  path: string;
  /** Type name */
  name: string;
}

// ============================================================================
// Meta Info
// ============================================================================

/** Module/package metadata */
export interface MetaInfo {
  /** Full name, e.g. moonbitlang/core */
  name: string;
  /** Author name */
  author: string;
  /** Version */
  version: string;
  /** License */
  license?: string;
  /** Keywords */
  keywords: string[];
  /** Description */
  description?: string;
  /** Repository URL */
  repository?: string;
  /** Dependencies (name, version) */
  deps: [string, string][];
}

// ============================================================================
// Resource Types
// ============================================================================

/** Module resource (root of entire package) */
export interface ModuleResources {
  kind: 'module';
  /** Metadata */
  meta_info: MetaInfo;
  /** Module index path */
  module_index_path: string;
}

/** Package resource (sub-package) */
export interface PackageResources {
  kind: 'package';
  /** Package data path */
  package_data_path: string;
  /** Source file list */
  source_files: string[];
  /** Parent module path */
  module_path: string;
}

/** Root package resource (both module and package) */
export interface RootPackageResources {
  kind: 'module_and_package';
  /** Metadata */
  meta_info: MetaInfo;
  /** Module index path */
  module_index_path: string;
  /** Package data path */
  package_data_path: string;
  /** Source file list */
  source_files: string[];
}

/** Resource kind */
export type ResourceKind = ModuleResources | PackageResources | RootPackageResources;

/** Resource info */
export interface Resource {
  /** README content */
  readme_content: string;
  /** Resource kind info */
  kind: ResourceKind;
}

// ============================================================================
// Documentation Types
// ============================================================================

/** Value/function documentation */
export interface ValueDoc {
  /** Name */
  name: string;
  /** Documentation string */
  docstring: string;
  /** Function signature (HTML format) */
  signature: string;
  /** Source location */
  loc: Loc;
}

/** Implementation documentation */
export interface ImplDoc {
  /** Implemented type */
  self: Stype;
  /** Implemented trait */
  trait: TypePath;
  /** Method list */
  methods: ValueDoc[];
}

/** Type documentation */
export interface TypeDoc {
  /** Type name */
  name: string;
  /** Documentation string */
  docstring: string;
  /** Type signature (HTML format) */
  signature: string;
  /** Source location */
  loc: Loc;
  /** Method list */
  methods: ValueDoc[];
  /** Implementation list */
  impls: ImplDoc[];
}

/** Trait documentation */
export interface TraitDoc {
  /** Trait name */
  name: string;
  /** Documentation string */
  docstring: string;
  /** Trait signature (HTML format) */
  signature: string;
  /** Source location */
  loc: Loc;
  /** Implementation list */
  impls: ImplDoc[];
  /** Object type info (optional) */
  object_type_info?: MiscDoc;
}

/** Type alias documentation */
export interface TypeAliasDoc {
  /** Alias name */
  name: string;
  /** Documentation string */
  docstring: string;
  /** Alias signature (HTML format) */
  signature: string;
  /** Source location */
  loc: Loc;
}

/** Error type documentation */
export interface ErrorDoc {
  /** Error name */
  name: string;
  /** Documentation string */
  docstring: string;
  /** Error signature (HTML format) */
  signature: string;
  /** Source location */
  loc: Loc;
  /** Implementation list */
  impls: ImplDoc[];
}

/** Miscellaneous documentation (e.g. extension methods) */
export interface MiscDoc {
  /** Name */
  name: string;
  /** Implementation list */
  impls: ImplDoc[];
  /** Method list */
  methods: ValueDoc[];
}

// ============================================================================
// Package Data
// ============================================================================

/** Complete package documentation data */
export interface PackageData {
  /** Package name */
  name: string;
  /** Type list */
  types: TypeDoc[];
  /** Trait list */
  traits: TraitDoc[];
  /** Type alias list */
  typealias: TypeAliasDoc[];
  /** Error type list */
  errors: ErrorDoc[];
  /** Value/function list */
  values: ValueDoc[];
  /** Miscellaneous (e.g. extension methods) */
  misc: MiscDoc[];
}

// ============================================================================
// Module Index
// ============================================================================

/** Implementation index */
export interface ImplIndex {
  /** Implemented type */
  self: Stype;
  /** Implemented trait */
  trait: TypePath;
  /** Method name list */
  methods: string[];
}

/** Trait index */
export interface TraitIndex {
  /** Trait name */
  name: string;
  /** Implementation index list */
  impls: ImplIndex[];
}

/** Type index */
export interface TypeIndex {
  /** Type name */
  name: string;
  /** Implementation index list */
  impls: ImplIndex[];
  /** Method name list */
  methods: string[];
}

/** Miscellaneous index */
export interface MiscIndex {
  /** Name */
  name: string;
  /** Implementation index list */
  impls: ImplIndex[];
  /** Method name list */
  methods: string[];
}

/** Package index */
export interface PackageIndex {
  /** Package path */
  path: string;
  /** Trait index list */
  traits: TraitIndex[];
  /** Type index list */
  types: TypeIndex[];
  /** Type alias name list */
  typealias: string[];
  /** Value name list */
  values: string[];
  /** Miscellaneous index list */
  misc: MiscIndex[];
}

/** Index node (tree structure) */
export interface IndexNode {
  /** Node name */
  name: string;
  /** Package index (optional) */
  package: PackageIndex | null;
  /** Child node list */
  childs: IndexNode[];
}

/** Module index */
export type ModuleIndex = IndexNode;

// ============================================================================
// API Types
// ============================================================================

/** Module summary (for list display) */
export interface ModuleSummary {
  /** Module name */
  name: string;
  /** Version */
  version: string;
  /** License */
  license: string;
  /** Repository URL */
  repository: string;
  /** Keywords */
  keywords: string[];
  /** Description */
  description: string;
  /** Whether new module */
  is_new: boolean;
  /** Created time */
  created_at: string;
}

/** Statistics */
export interface Statistics {
  /** Total modules */
  total_modules: number;
  /** Total packages */
  total_packages: number;
  /** Total lines of code */
  total_lines: number;
}

/** User module info */
export interface UserModule {
  /** Module name */
  name: string;
  /** Version */
  version: string;
}

/** User info */
export interface UserInfo {
  /** Username */
  username: string;
  /** Avatar URL */
  avatar_url: string | null;
  /** Published modules list */
  modules: UserModule[];
}

/** Code frequency data */
export interface CodeFrequency {
  [date: string]: number;
}

// ============================================================================
// Full Module Data (for batch download)
// ============================================================================

/** Full module data including all packages */
export interface FullModuleData {
  /** Module path */
  path: string;
  /** Module resource */
  resource: Resource;
  /** Module index */
  index: ModuleIndex;
  /** All package data, keyed by package path */
  packages: Map<string, PackageData>;
}
