// Mooncakes Protocol
// Protocol library for accessing mooncakes.io content and package data

// ============================================================================
// Type Exports
// ============================================================================

export type {
  // Basic types
  Loc,
  TypePath,
  Stype,
  StypeConstr,
  StypeArrow,
  StypeParam,
  StypePath,
  
  // Meta info
  MetaInfo,
  
  // Resource types
  ModuleResources,
  PackageResources,
  RootPackageResources,
  ResourceKind,
  Resource,
  
  // Documentation types
  ValueDoc,
  ImplDoc,
  TypeDoc,
  TraitDoc,
  TypeAliasDoc,
  ErrorDoc,
  MiscDoc,
  PackageData,
  
  // Index types
  ImplIndex,
  TraitIndex,
  TypeIndex,
  MiscIndex,
  PackageIndex,
  IndexNode,
  ModuleIndex,
  
  // API types
  ModuleSummary,
  Statistics,
  UserModule,
  UserInfo,
  CodeFrequency,
  
  // Full module data
  FullModuleData,
} from './types.js';

// ============================================================================
// Parser Exports
// ============================================================================

export {
  // Error type
  ParseError,
  
  // Basic parsers
  parseLoc,
  parseTypePath,
  parseStype,
  parseMetaInfo,
  
  // Resource parsers
  parseResource,
  
  // Documentation parsers
  parseValueDoc,
  parseImplDoc,
  parseTypeDoc,
  parseTraitDoc,
  parseTypeAliasDoc,
  parseErrorDoc,
  parseMiscDoc,
  parsePackageData,
  
  // Index parsers
  parseImplIndex,
  parseTraitIndex,
  parseTypeIndex,
  parseMiscIndex,
  parsePackageIndex,
  parseIndexNode,
  parseModuleIndex,
} from './parsers.js';

// ============================================================================
// Client Exports
// ============================================================================

export {
  MooncakesClient,
  setDefaultClientOptions,
  
  // Convenience functions
  getRecentModules,
  getAllModules,
  getStatistics,
  getUser,
  getResource,
  getPackageData,
  getModuleIndex,
  
  // Batch operations
  getPackageDataBatch,
  getFullModuleData,
} from './client.js';

export type { MooncakesClientOptions } from './client.js';

// ============================================================================
// Utility Exports
// ============================================================================

export {
  // Traversal utilities
  traverseIndexNode,
  traverseModuleIndex,
  getPackageNodes,
  getAllPackagePaths,
  findNodeByPath,
  getNodePath,
  buildNodeMap,
  getDescendantPackages,
  getChildPackages,
  
  // Type utilities
  stypeToString,
  typePathToString,
  getImplDocId,
  getImplIndexId,
  
  // Search utilities
  buildSearchEntries,
  fuzzySearch,
  
  // Formatting utilities
  stripHtmlTags,
  formatDocstring,
} from './utils.js';

export type { SearchEntry, SearchEntryKind } from './utils.js';
