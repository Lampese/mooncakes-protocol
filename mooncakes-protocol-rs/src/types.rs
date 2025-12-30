use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// ============================================================================
// Location
// ============================================================================

/// Source code location
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Loc {
    /// Package path
    pub path: String,
    /// File name
    pub file: String,
    /// Line number
    pub line: u32,
    /// Column number
    pub column: u32,
}

// ============================================================================
// Type Path
// ============================================================================

/// Type path, represents fully qualified name
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TypePath {
    /// Package path
    pub path: String,
    /// Type name
    pub name: String,
}

/// Semantic type, represents complete type information
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Stype {
    /// Constructor type, e.g. Array[Int]
    Constr {
        /// Constructor type path
        constructor: TypePath,
        /// Type arguments
        arguments: Vec<Stype>,
    },
    /// Arrow/function type
    Arrow {
        /// Parameter types
        parameters: Vec<Stype>,
        /// Return type
        return_type: Box<Stype>,
        /// Error type (optional)
        #[serde(skip_serializing_if = "Option::is_none")]
        error_type: Option<Box<Stype>>,
        /// Whether async
        #[serde(default)]
        is_async: bool,
    },
    /// Type parameter, e.g. T
    Param {
        /// Parameter name
        name: String,
    },
    /// Simple type path (fallback for untagged)
    #[serde(untagged)]
    Path {
        /// Package path
        path: String,
        /// Type name
        name: String,
    },
}

// ============================================================================
// Meta Info
// ============================================================================

/// Module/package metadata
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MetaInfo {
    /// Full name, e.g. moonbitlang/core
    pub name: String,
    /// Version
    #[serde(default)]
    pub version: String,
    /// License
    #[serde(skip_serializing_if = "Option::is_none")]
    pub license: Option<String>,
    /// Keywords
    #[serde(default)]
    pub keywords: Vec<String>,
    /// Description
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// Repository URL
    #[serde(skip_serializing_if = "Option::is_none")]
    pub repository: Option<String>,
    /// Dependencies
    #[serde(default)]
    pub deps: HashMap<String, String>,
}

impl MetaInfo {
    /// Get author name from module name
    pub fn author(&self) -> &str {
        self.name.split('/').next().unwrap_or("")
    }
}

// ============================================================================
// Resource Types
// ============================================================================

/// Resource kind
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum ResourceKind {
    /// Module (root of package, contains metadata)
    Module {
        /// Metadata
        meta_info: MetaInfo,
        /// Module index path
        module_index: String,
    },
    /// Sub-package (contains code documentation)
    Package {
        /// Package data path
        package_data: String,
        /// Source file list
        source_files: Vec<String>,
        /// Parent module path
        module_path: String,
    },
    /// Both module and package
    ModuleAndPackage {
        /// Metadata
        meta_info: MetaInfo,
        /// Module index path
        module_index: String,
        /// Package data path
        package_data: String,
        /// Source file list
        source_files: Vec<String>,
    },
}

/// Resource info
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Resource {
    /// README content
    pub readme_content: String,
    /// Resource kind info (flattened)
    #[serde(flatten)]
    pub kind: ResourceKind,
}

// ============================================================================
// Documentation Types
// ============================================================================

/// Value/function documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ValueDoc {
    /// Name
    pub name: String,
    /// Documentation string
    pub docstring: String,
    /// Function signature (HTML format)
    pub signature: String,
    /// Source location
    pub loc: Loc,
}

/// Implementation documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ImplDoc {
    /// Implemented type
    #[serde(rename = "self")]
    pub self_type: Stype,
    /// Implemented trait
    #[serde(rename = "trait")]
    pub trait_type: TypePath,
    /// Method list
    pub methods: Vec<ValueDoc>,
}

/// Type documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TypeDoc {
    /// Type name
    pub name: String,
    /// Documentation string
    pub docstring: String,
    /// Type signature (HTML format)
    pub signature: String,
    /// Source location
    pub loc: Loc,
    /// Method list
    pub methods: Vec<ValueDoc>,
    /// Implementation list
    pub impls: Vec<ImplDoc>,
}

/// Trait documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TraitDoc {
    /// Trait name
    pub name: String,
    /// Documentation string
    pub docstring: String,
    /// Trait signature (HTML format)
    pub signature: String,
    /// Source location
    pub loc: Loc,
    /// Implementation list
    pub impls: Vec<ImplDoc>,
    /// Object type info (optional)
    #[serde(skip_serializing_if = "Option::is_none")]
    pub object_type_info: Option<MiscDoc>,
}

/// Type alias documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TypeAliasDoc {
    /// Alias name
    pub name: String,
    /// Documentation string
    pub docstring: String,
    /// Alias signature (HTML format)
    pub signature: String,
    /// Source location
    pub loc: Loc,
}

/// Error type documentation
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ErrorDoc {
    /// Error name
    pub name: String,
    /// Documentation string
    pub docstring: String,
    /// Error signature (HTML format)
    pub signature: String,
    /// Source location
    pub loc: Loc,
    /// Implementation list
    #[serde(default)]
    pub impls: Vec<ImplDoc>,
}

/// Miscellaneous documentation (e.g. extension methods)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MiscDoc {
    /// Name
    pub name: String,
    /// Implementation list
    pub impls: Vec<ImplDoc>,
    /// Method list
    pub methods: Vec<ValueDoc>,
}

// ============================================================================
// Package Data
// ============================================================================

/// Complete package documentation data
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PackageData {
    /// Package name
    pub name: String,
    /// Type list
    pub types: Vec<TypeDoc>,
    /// Trait list
    pub traits: Vec<TraitDoc>,
    /// Type alias list
    pub typealias: Vec<TypeAliasDoc>,
    /// Error type list
    #[serde(default)]
    pub errors: Vec<ErrorDoc>,
    /// Value/function list
    pub values: Vec<ValueDoc>,
    /// Miscellaneous (e.g. extension methods)
    pub misc: Vec<MiscDoc>,
}

// ============================================================================
// Module Index
// ============================================================================

/// Implementation index
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ImplIndex {
    /// Implemented type
    #[serde(rename = "self")]
    pub self_type: Stype,
    /// Implemented trait
    #[serde(rename = "trait")]
    pub trait_type: TypePath,
    /// Method name list
    pub methods: Vec<String>,
}

/// Trait index
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TraitIndex {
    /// Trait name
    pub name: String,
    /// Implementation index list
    pub impls: Vec<ImplIndex>,
}

/// Type index
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TypeIndex {
    /// Type name
    pub name: String,
    /// Implementation index list
    pub impls: Vec<ImplIndex>,
    /// Method name list
    pub methods: Vec<String>,
}

/// Miscellaneous index
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MiscIndex {
    /// Name
    pub name: String,
    /// Implementation index list
    pub impls: Vec<ImplIndex>,
    /// Method name list
    pub methods: Vec<String>,
}

/// Package index
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PackageIndex {
    /// Package path
    pub path: String,
    /// Trait index list
    pub traits: Vec<TraitIndex>,
    /// Type index list
    pub types: Vec<TypeIndex>,
    /// Type alias name list
    pub typealias: Vec<String>,
    /// Value name list
    pub values: Vec<String>,
    /// Miscellaneous index list
    pub misc: Vec<MiscIndex>,
}

/// Index node (tree structure)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct IndexNode {
    /// Node name
    pub name: String,
    /// Package index (optional)
    pub package: Option<PackageIndex>,
    /// Child node list
    pub childs: Vec<IndexNode>,
}

/// Module index (alias for IndexNode)
pub type ModuleIndex = IndexNode;

// ============================================================================
// API Types
// ============================================================================

/// Module summary (for list display)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ModuleSummary {
    /// Module name
    pub name: String,
    /// Version
    pub version: String,
    /// License
    #[serde(default)]
    pub license: String,
    /// Repository URL
    #[serde(default)]
    pub repository: String,
    /// Keywords
    #[serde(default)]
    pub keywords: Vec<String>,
    /// Description
    #[serde(default)]
    pub description: String,
    /// Whether new module
    #[serde(default)]
    pub is_new: bool,
    /// Created time
    #[serde(default)]
    pub created_at: String,
}

/// Statistics
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Statistics {
    /// Total modules
    pub total_modules: u64,
    /// Total packages
    pub total_packages: u64,
    /// Total lines of code
    pub total_lines: u64,
}

/// User module info
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct UserModule {
    /// Module name
    pub name: String,
    /// Version
    pub version: String,
}

/// User info
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct UserInfo {
    /// Username
    pub username: String,
    /// Avatar URL
    pub avatar_url: Option<String>,
    /// Published modules list
    pub modules: Vec<UserModule>,
}

/// Code frequency data
pub type CodeFrequency = HashMap<String, u64>;

// ============================================================================
// Full Module Data
// ============================================================================

/// Full module data including all packages
#[derive(Debug, Clone)]
pub struct FullModuleData {
    /// Module path
    pub path: String,
    /// Module resource
    pub resource: Resource,
    /// Module index
    pub index: ModuleIndex,
    /// All package data, keyed by package path
    pub packages: HashMap<String, PackageData>,
}

