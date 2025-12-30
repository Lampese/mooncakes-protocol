import type {
  IndexNode,
  ModuleIndex,
  PackageIndex,
  Stype,
  TypePath,
  ImplDoc,
  ImplIndex,
} from './types.js';

// ============================================================================
// Module Index Traversal
// ============================================================================

/**
 * Traverse index node and all its children
 * @param node Index node
 * @yields All nodes (depth-first)
 */
export function* traverseIndexNode(node: IndexNode): Generator<IndexNode> {
  yield node;
  for (const child of node.childs) {
    yield* traverseIndexNode(child);
  }
}

/**
 * Traverse all nodes in module index
 * @param index Module index
 * @yields All nodes
 */
export function* traverseModuleIndex(index: ModuleIndex): Generator<IndexNode> {
  yield* traverseIndexNode(index);
}

/**
 * Get all nodes that contain package data
 * @param index Module index
 * @yields Nodes with package index
 */
export function* getPackageNodes(index: ModuleIndex): Generator<{ node: IndexNode; pkg: PackageIndex }> {
  for (const node of traverseModuleIndex(index)) {
    if (node.package) {
      yield { node, pkg: node.package };
    }
  }
}

/**
 * Get all package paths from module index
 * @param index Module index
 * @returns Array of package paths
 */
export function getAllPackagePaths(index: ModuleIndex): string[] {
  const paths: string[] = [];
  for (const { pkg } of getPackageNodes(index)) {
    paths.push(pkg.path);
  }
  return paths;
}

/**
 * Find node by path
 * @param index Module index
 * @param path Package path, e.g. "moonbitlang/core/array"
 * @returns Found node or undefined
 */
export function findNodeByPath(index: ModuleIndex, path: string): IndexNode | undefined {
  const parts = path.replace(/^\/+|\/+$/g, '').split('/');
  
  let current: IndexNode | undefined = index;
  
  // First part should match root node name
  if (parts.length === 0) return undefined;
  if (parts[0] !== current.name) return undefined;
  
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    current = current.childs.find(c => c.name === part);
    if (!current) return undefined;
  }
  
  return current;
}

/**
 * Get full path of a node
 * @param index Module index
 * @param targetNode Target node
 * @returns Full path or undefined
 */
export function getNodePath(index: ModuleIndex, targetNode: IndexNode): string | undefined {
  function search(node: IndexNode, path: string[]): string[] | undefined {
    if (node === targetNode) {
      return path;
    }
    for (const child of node.childs) {
      const result = search(child, [...path, child.name]);
      if (result) return result;
    }
    return undefined;
  }
  
  const result = search(index, [index.name]);
  return result?.join('/');
}

/**
 * Build a map of path -> node
 * @param index Module index
 * @returns Map from path to node
 */
export function buildNodeMap(index: ModuleIndex): Map<string, IndexNode> {
  const map = new Map<string, IndexNode>();
  
  function traverse(node: IndexNode, path: string): void {
    map.set(path, node);
    for (const child of node.childs) {
      traverse(child, `${path}/${child.name}`);
    }
  }
  
  traverse(index, index.name);
  return map;
}

/**
 * Get all descendant packages of a node (not just direct children)
 * @param node Starting node
 * @returns Array of package index
 */
export function getDescendantPackages(node: IndexNode): PackageIndex[] {
  const packages: PackageIndex[] = [];
  
  function traverse(n: IndexNode): void {
    if (n.package) {
      packages.push(n.package);
    }
    for (const child of n.childs) {
      traverse(child);
    }
  }
  
  traverse(node);
  return packages;
}

/**
 * Get direct child packages of a node
 * @param node Parent node
 * @returns Array of package index from direct children
 */
export function getChildPackages(node: IndexNode): PackageIndex[] {
  const packages: PackageIndex[] = [];
  for (const child of node.childs) {
    if (child.package) {
      packages.push(child.package);
    }
  }
  return packages;
}

// ============================================================================
// Type Utilities
// ============================================================================

/**
 * Convert Stype to readable string
 * @param stype Semantic type
 * @returns Readable type string
 */
export function stypeToString(stype: Stype): string {
  switch (stype.kind) {
    case 'constr': {
      const name = stype.constructor.name;
      if (stype.arguments.length === 0) {
        return name;
      }
      const args = stype.arguments.map(stypeToString).join(', ');
      return `${name}[${args}]`;
    }
    case 'arrow': {
      const params = stype.parameters.map(stypeToString).join(', ');
      const ret = stypeToString(stype.return_type);
      let result = `(${params}) -> ${ret}`;
      if (stype.error_type) {
        result += ` raise ${stypeToString(stype.error_type)}`;
      }
      if (stype.is_async) {
        result = `async ${result}`;
      }
      return result;
    }
    case 'param':
      return stype.name;
    case 'path':
      return stype.name;
    default:
      return 'unknown';
  }
}

/**
 * Convert TypePath to readable string
 * @param typePath Type path
 * @returns Fully qualified name
 */
export function typePathToString(typePath: TypePath): string {
  return `${typePath.path}#${typePath.name}`;
}

/**
 * Get unique identifier for implementation documentation
 * @param impl Implementation documentation
 */
export function getImplDocId(impl: ImplDoc): string {
  const selfStr = stypeToString(impl.self);
  const traitStr = typePathToString(impl.trait);
  return `${selfStr}-for-${traitStr}`;
}

/**
 * Get unique identifier for implementation index
 * @param impl Implementation index
 */
export function getImplIndexId(impl: ImplIndex): string {
  const selfStr = stypeToString(impl.self);
  const traitStr = typePathToString(impl.trait);
  return `${selfStr}-for-${traitStr}`;
}

// ============================================================================
// Search Utilities
// ============================================================================

/** Search entry kind */
export type SearchEntryKind = 
  | 'Package' 
  | 'Type' 
  | 'Trait' 
  | 'TypeAlias' 
  | 'Value' 
  | 'Method' 
  | 'Misc';

/** Search entry */
export interface SearchEntry {
  /** Name */
  name: string;
  /** Kind */
  kind: SearchEntryKind;
  /** Package path */
  packagePath: string;
  /** Link href */
  href: string;
}

/**
 * Build search entries from module index
 * @param index Module index
 * @returns Array of search entries
 */
export function buildSearchEntries(index: ModuleIndex): SearchEntry[] {
  const entries: SearchEntry[] = [];
  
  for (const { pkg } of getPackageNodes(index)) {
    const pkgPath = pkg.path;
    const baseHref = `/docs/${pkgPath}`;
    
    // Add package entry
    entries.push({
      name: pkgPath,
      kind: 'Package',
      packagePath: pkgPath,
      href: baseHref,
    });
    
    // Add type entries
    for (const type of pkg.types) {
      entries.push({
        name: type.name,
        kind: 'Type',
        packagePath: pkgPath,
        href: `${baseHref}#${type.name}`,
      });
      
      // Add method entries
      for (const method of type.methods) {
        entries.push({
          name: `${type.name}::${method}`,
          kind: 'Method',
          packagePath: pkgPath,
          href: `${baseHref}#${type.name}.${method}`,
        });
      }
    }
    
    // Add trait entries
    for (const trait of pkg.traits) {
      entries.push({
        name: trait.name,
        kind: 'Trait',
        packagePath: pkgPath,
        href: `${baseHref}#${trait.name}`,
      });
    }
    
    // Add type alias entries
    for (const alias of pkg.typealias) {
      entries.push({
        name: alias,
        kind: 'TypeAlias',
        packagePath: pkgPath,
        href: `${baseHref}#${alias}`,
      });
    }
    
    // Add value entries
    for (const value of pkg.values) {
      entries.push({
        name: value,
        kind: 'Value',
        packagePath: pkgPath,
        href: `${baseHref}#${value}`,
      });
    }
    
    // Add misc entries
    for (const misc of pkg.misc) {
      entries.push({
        name: misc.name,
        kind: 'Misc',
        packagePath: pkgPath,
        href: `${baseHref}#${misc.name}`,
      });
    }
  }
  
  return entries;
}

/**
 * Simple fuzzy search
 * @param entries Search entries
 * @param query Search keyword
 * @param limit Result limit
 * @returns Matching entries
 */
export function fuzzySearch(
  entries: SearchEntry[],
  query: string,
  limit: number = 50
): SearchEntry[] {
  if (!query.trim()) {
    return [];
  }
  
  const lowerQuery = query.toLowerCase();
  const scored: Array<{ entry: SearchEntry; score: number }> = [];
  
  for (const entry of entries) {
    const lowerName = entry.name.toLowerCase();
    
    // Exact match gets highest score
    if (lowerName === lowerQuery) {
      scored.push({ entry, score: 1000 });
      continue;
    }
    
    // Prefix match
    if (lowerName.startsWith(lowerQuery)) {
      scored.push({ entry, score: 500 + (100 - entry.name.length) });
      continue;
    }
    
    // Contains match
    if (lowerName.includes(lowerQuery)) {
      scored.push({ entry, score: 100 + (100 - entry.name.length) });
      continue;
    }
    
    // Simple fuzzy match (all chars appear in order)
    let qi = 0;
    for (let i = 0; i < lowerName.length && qi < lowerQuery.length; i++) {
      if (lowerName[i] === lowerQuery[qi]) {
        qi++;
      }
    }
    if (qi === lowerQuery.length) {
      scored.push({ entry, score: 10 + (100 - entry.name.length) });
    }
  }
  
  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);
  
  return scored.slice(0, limit).map(s => s.entry);
}

// ============================================================================
// Formatting Utilities
// ============================================================================

/**
 * Extract plain text from signature (remove HTML tags)
 * @param signature HTML format signature
 * @returns Plain text signature
 */
export function stripHtmlTags(signature: string): string {
  return signature.replace(/<[^>]*>/g, '');
}

/**
 * Format docstring (handle newlines etc.)
 * @param docstring Documentation string
 * @returns Formatted documentation
 */
export function formatDocstring(docstring: string): string {
  return docstring
    .trim()
    .split('\n')
    .map(line => line.trim())
    .join('\n');
}
