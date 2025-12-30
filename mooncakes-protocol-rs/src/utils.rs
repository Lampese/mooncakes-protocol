use crate::types::*;

// ============================================================================
// Module Index Traversal
// ============================================================================

/// Iterator over all nodes in an index tree
pub struct IndexNodeIter<'a> {
    stack: Vec<&'a IndexNode>,
}

impl<'a> Iterator for IndexNodeIter<'a> {
    type Item = &'a IndexNode;

    fn next(&mut self) -> Option<Self::Item> {
        let node = self.stack.pop()?;
        // Push children in reverse order for depth-first traversal
        for child in node.childs.iter().rev() {
            self.stack.push(child);
        }
        Some(node)
    }
}

/// Traverse all nodes in module index
pub fn traverse_module_index(index: &ModuleIndex) -> IndexNodeIter<'_> {
    IndexNodeIter {
        stack: vec![index],
    }
}

/// Get all nodes that contain package data
pub fn get_package_nodes(index: &ModuleIndex) -> impl Iterator<Item = (&IndexNode, &PackageIndex)> {
    traverse_module_index(index).filter_map(|node| {
        node.package.as_ref().map(|pkg| (node, pkg))
    })
}

/// Get all package paths from module index
pub fn get_all_package_paths(index: &ModuleIndex) -> Vec<String> {
    get_package_nodes(index)
        .map(|(_, pkg)| pkg.path.clone())
        .collect()
}

/// Find node by path
pub fn find_node_by_path<'a>(index: &'a ModuleIndex, path: &str) -> Option<&'a IndexNode> {
    let path = path.trim_matches('/');
    let parts: Vec<&str> = path.split('/').collect();
    
    if parts.is_empty() {
        return None;
    }
    
    // First part should match root node name
    if parts[0] != index.name {
        return None;
    }
    
    let mut current = index;
    for part in &parts[1..] {
        current = current.childs.iter().find(|c| c.name == *part)?;
    }
    
    Some(current)
}

/// Get full path of a node by searching the tree
pub fn get_node_path(index: &ModuleIndex, target: &IndexNode) -> Option<String> {
    fn search<'a>(node: &'a IndexNode, target: &IndexNode, path: &mut Vec<&'a str>) -> bool {
        path.push(&node.name);
        if std::ptr::eq(node, target) {
            return true;
        }
        for child in &node.childs {
            if search(child, target, path) {
                return true;
            }
        }
        path.pop();
        false
    }
    
    let mut path = Vec::new();
    if search(index, target, &mut path) {
        Some(path.join("/"))
    } else {
        None
    }
}

/// Build a map of path -> node reference
pub fn build_node_map(index: &ModuleIndex) -> std::collections::HashMap<String, &IndexNode> {
    let mut map = std::collections::HashMap::new();
    
    fn traverse<'a>(
        node: &'a IndexNode,
        path: String,
        map: &mut std::collections::HashMap<String, &'a IndexNode>,
    ) {
        map.insert(path.clone(), node);
        for child in &node.childs {
            traverse(child, format!("{}/{}", path, child.name), map);
        }
    }
    
    traverse(index, index.name.clone(), &mut map);
    map
}

/// Get all descendant packages of a node
pub fn get_descendant_packages(node: &IndexNode) -> Vec<&PackageIndex> {
    let mut packages = Vec::new();
    
    fn traverse<'a>(n: &'a IndexNode, packages: &mut Vec<&'a PackageIndex>) {
        if let Some(ref pkg) = n.package {
            packages.push(pkg);
        }
        for child in &n.childs {
            traverse(child, packages);
        }
    }
    
    traverse(node, &mut packages);
    packages
}

/// Get direct child packages of a node
pub fn get_child_packages(node: &IndexNode) -> Vec<&PackageIndex> {
    node.childs
        .iter()
        .filter_map(|child| child.package.as_ref())
        .collect()
}

// ============================================================================
// Type Utilities
// ============================================================================

/// Convert Stype to readable string
pub fn stype_to_string(stype: &Stype) -> String {
    match stype {
        Stype::Constr { constructor, arguments } => {
            if arguments.is_empty() {
                constructor.name.clone()
            } else {
                let args: Vec<String> = arguments.iter().map(stype_to_string).collect();
                format!("{}[{}]", constructor.name, args.join(", "))
            }
        }
        Stype::Arrow {
            parameters,
            return_type,
            error_type,
            is_async,
        } => {
            let params: Vec<String> = parameters.iter().map(stype_to_string).collect();
            let ret = stype_to_string(return_type);
            let mut result = format!("({}) -> {}", params.join(", "), ret);
            if let Some(err) = error_type {
                result.push_str(&format!(" raise {}", stype_to_string(err)));
            }
            if *is_async {
                result = format!("async {}", result);
            }
            result
        }
        Stype::Param { name } => name.clone(),
        Stype::Path { name, .. } => name.clone(),
    }
}

/// Convert TypePath to readable string
pub fn type_path_to_string(type_path: &TypePath) -> String {
    format!("{}#{}", type_path.path, type_path.name)
}

/// Get unique identifier for implementation documentation
pub fn get_impl_doc_id(impl_doc: &ImplDoc) -> String {
    let self_str = stype_to_string(&impl_doc.self_type);
    let trait_str = type_path_to_string(&impl_doc.trait_type);
    format!("{}-for-{}", self_str, trait_str)
}

/// Get unique identifier for implementation index
pub fn get_impl_index_id(impl_index: &ImplIndex) -> String {
    let self_str = stype_to_string(&impl_index.self_type);
    let trait_str = type_path_to_string(&impl_index.trait_type);
    format!("{}-for-{}", self_str, trait_str)
}

// ============================================================================
// Search Utilities
// ============================================================================

/// Search entry kind
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SearchEntryKind {
    Package,
    Type,
    Trait,
    TypeAlias,
    Value,
    Method,
    Misc,
}

/// Search entry
#[derive(Debug, Clone)]
pub struct SearchEntry {
    /// Name
    pub name: String,
    /// Kind
    pub kind: SearchEntryKind,
    /// Package path
    pub package_path: String,
    /// Link href
    pub href: String,
}

/// Build search entries from module index
pub fn build_search_entries(index: &ModuleIndex) -> Vec<SearchEntry> {
    let mut entries = Vec::new();
    
    for (_, pkg) in get_package_nodes(index) {
        let pkg_path = &pkg.path;
        let base_href = format!("/docs/{}", pkg_path);
        
        // Add package entry
        entries.push(SearchEntry {
            name: pkg_path.clone(),
            kind: SearchEntryKind::Package,
            package_path: pkg_path.clone(),
            href: base_href.clone(),
        });
        
        // Add type entries
        for type_idx in &pkg.types {
            entries.push(SearchEntry {
                name: type_idx.name.clone(),
                kind: SearchEntryKind::Type,
                package_path: pkg_path.clone(),
                href: format!("{}#{}", base_href, type_idx.name),
            });
            
            // Add method entries
            for method in &type_idx.methods {
                entries.push(SearchEntry {
                    name: format!("{}::{}", type_idx.name, method),
                    kind: SearchEntryKind::Method,
                    package_path: pkg_path.clone(),
                    href: format!("{}#{}.{}", base_href, type_idx.name, method),
                });
            }
        }
        
        // Add trait entries
        for trait_idx in &pkg.traits {
            entries.push(SearchEntry {
                name: trait_idx.name.clone(),
                kind: SearchEntryKind::Trait,
                package_path: pkg_path.clone(),
                href: format!("{}#{}", base_href, trait_idx.name),
            });
        }
        
        // Add type alias entries
        for alias in &pkg.typealias {
            entries.push(SearchEntry {
                name: alias.clone(),
                kind: SearchEntryKind::TypeAlias,
                package_path: pkg_path.clone(),
                href: format!("{}#{}", base_href, alias),
            });
        }
        
        // Add value entries
        for value in &pkg.values {
            entries.push(SearchEntry {
                name: value.clone(),
                kind: SearchEntryKind::Value,
                package_path: pkg_path.clone(),
                href: format!("{}#{}", base_href, value),
            });
        }
        
        // Add misc entries
        for misc in &pkg.misc {
            entries.push(SearchEntry {
                name: misc.name.clone(),
                kind: SearchEntryKind::Misc,
                package_path: pkg_path.clone(),
                href: format!("{}#{}", base_href, misc.name),
            });
        }
    }
    
    entries
}

/// Simple fuzzy search
pub fn fuzzy_search<'a>(entries: &'a [SearchEntry], query: &str, limit: usize) -> Vec<&'a SearchEntry> {
    let query = query.trim();
    if query.is_empty() {
        return Vec::new();
    }
    
    let lower_query = query.to_lowercase();
    let mut scored: Vec<(&SearchEntry, i32)> = Vec::new();
    
    for entry in entries {
        let lower_name = entry.name.to_lowercase();
        
        // Exact match gets highest score
        if lower_name == lower_query {
            scored.push((entry, 1000));
            continue;
        }
        
        // Prefix match
        if lower_name.starts_with(&lower_query) {
            scored.push((entry, 500 + (100 - entry.name.len() as i32)));
            continue;
        }
        
        // Contains match
        if lower_name.contains(&lower_query) {
            scored.push((entry, 100 + (100 - entry.name.len() as i32)));
            continue;
        }
        
        // Simple fuzzy match (all chars appear in order)
        let mut qi = 0;
        let query_chars: Vec<char> = lower_query.chars().collect();
        for c in lower_name.chars() {
            if qi < query_chars.len() && c == query_chars[qi] {
                qi += 1;
            }
        }
        if qi == query_chars.len() {
            scored.push((entry, 10 + (100 - entry.name.len() as i32)));
        }
    }
    
    // Sort by score descending
    scored.sort_by(|a, b| b.1.cmp(&a.1));
    
    scored.into_iter().take(limit).map(|(e, _)| e).collect()
}

// ============================================================================
// Formatting Utilities
// ============================================================================

/// Extract plain text from signature (remove HTML tags)
pub fn strip_html_tags(signature: &str) -> String {
    let mut result = String::new();
    let mut in_tag = false;
    
    for c in signature.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => result.push(c),
            _ => {}
        }
    }
    
    result
}

/// Format docstring (handle newlines etc.)
pub fn format_docstring(docstring: &str) -> String {
    docstring
        .trim()
        .lines()
        .map(|line| line.trim())
        .collect::<Vec<_>>()
        .join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;

    // Helper to create a test module index
    fn create_test_index() -> ModuleIndex {
        IndexNode {
            name: "moonbitlang".to_string(),
            package: None,
            childs: vec![
                IndexNode {
                    name: "core".to_string(),
                    package: None,
                    childs: vec![
                        IndexNode {
                            name: "array".to_string(),
                            package: Some(PackageIndex {
                                path: "moonbitlang/core/array".to_string(),
                                traits: vec![],
                                types: vec![TypeIndex {
                                    name: "Array".to_string(),
                                    impls: vec![],
                                    methods: vec!["push".to_string(), "pop".to_string()],
                                }],
                                typealias: vec!["View".to_string()],
                                values: vec!["new".to_string()],
                                misc: vec![],
                            }),
                            childs: vec![],
                        },
                        IndexNode {
                            name: "immut".to_string(),
                            package: None,
                            childs: vec![
                                IndexNode {
                                    name: "list".to_string(),
                                    package: Some(PackageIndex {
                                        path: "moonbitlang/core/immut/list".to_string(),
                                        traits: vec![],
                                        types: vec![],
                                        typealias: vec![],
                                        values: vec!["nil".to_string()],
                                        misc: vec![],
                                    }),
                                    childs: vec![],
                                },
                            ],
                        },
                    ],
                },
            ],
        }
    }

    // ========================================================================
    // Traversal Tests
    // ========================================================================

    #[test]
    fn test_traverse_module_index() {
        let index = create_test_index();
        let nodes: Vec<_> = traverse_module_index(&index).collect();
        
        assert_eq!(nodes.len(), 5); // moonbitlang, core, array, immut, list
        assert_eq!(nodes[0].name, "moonbitlang");
    }

    #[test]
    fn test_get_package_nodes() {
        let index = create_test_index();
        let packages: Vec<_> = get_package_nodes(&index).collect();
        
        assert_eq!(packages.len(), 2); // array, list
        
        let paths: Vec<_> = packages.iter().map(|(_, pkg)| pkg.path.as_str()).collect();
        assert!(paths.contains(&"moonbitlang/core/array"));
        assert!(paths.contains(&"moonbitlang/core/immut/list"));
    }

    #[test]
    fn test_get_all_package_paths() {
        let index = create_test_index();
        let paths = get_all_package_paths(&index);
        
        assert_eq!(paths.len(), 2);
        assert!(paths.contains(&"moonbitlang/core/array".to_string()));
        assert!(paths.contains(&"moonbitlang/core/immut/list".to_string()));
    }

    #[test]
    fn test_find_node_by_path() {
        let index = create_test_index();
        
        // Find root
        let node = find_node_by_path(&index, "moonbitlang");
        assert!(node.is_some());
        assert_eq!(node.unwrap().name, "moonbitlang");
        
        // Find nested node
        let node = find_node_by_path(&index, "moonbitlang/core/array");
        assert!(node.is_some());
        assert_eq!(node.unwrap().name, "array");
        
        // Find deeply nested node
        let node = find_node_by_path(&index, "moonbitlang/core/immut/list");
        assert!(node.is_some());
        assert_eq!(node.unwrap().name, "list");
        
        // Not found
        let node = find_node_by_path(&index, "moonbitlang/core/nonexistent");
        assert!(node.is_none());
    }

    #[test]
    fn test_build_node_map() {
        let index = create_test_index();
        let map = build_node_map(&index);
        
        assert_eq!(map.len(), 5);
        assert!(map.contains_key("moonbitlang"));
        assert!(map.contains_key("moonbitlang/core"));
        assert!(map.contains_key("moonbitlang/core/array"));
        assert!(map.contains_key("moonbitlang/core/immut"));
        assert!(map.contains_key("moonbitlang/core/immut/list"));
    }

    #[test]
    fn test_get_descendant_packages() {
        let index = create_test_index();
        
        // From root
        let packages = get_descendant_packages(&index);
        assert_eq!(packages.len(), 2);
        
        // From core
        let core = find_node_by_path(&index, "moonbitlang/core").unwrap();
        let packages = get_descendant_packages(core);
        assert_eq!(packages.len(), 2);
        
        // From immut
        let immut = find_node_by_path(&index, "moonbitlang/core/immut").unwrap();
        let packages = get_descendant_packages(immut);
        assert_eq!(packages.len(), 1);
    }

    #[test]
    fn test_get_child_packages() {
        let index = create_test_index();
        
        let core = find_node_by_path(&index, "moonbitlang/core").unwrap();
        let packages = get_child_packages(core);
        
        // Only array is a direct child with package, immut has no package
        assert_eq!(packages.len(), 1);
        assert_eq!(packages[0].path, "moonbitlang/core/array");
    }

    // ========================================================================
    // Type Utility Tests
    // ========================================================================

    #[test]
    fn test_stype_to_string_constr() {
        let stype = Stype::Constr {
            constructor: TypePath {
                path: "moonbitlang/core/builtin".to_string(),
                name: "Array".to_string(),
            },
            arguments: vec![Stype::Param { name: "T".to_string() }],
        };
        
        assert_eq!(stype_to_string(&stype), "Array[T]");
    }

    #[test]
    fn test_stype_to_string_arrow() {
        let stype = Stype::Arrow {
            parameters: vec![
                Stype::Param { name: "A".to_string() },
                Stype::Param { name: "B".to_string() },
            ],
            return_type: Box::new(Stype::Param { name: "C".to_string() }),
            error_type: None,
            is_async: false,
        };
        
        assert_eq!(stype_to_string(&stype), "(A, B) -> C");
    }

    #[test]
    fn test_type_path_to_string() {
        let tp = TypePath {
            path: "moonbitlang/core/builtin".to_string(),
            name: "Array".to_string(),
        };
        
        assert_eq!(type_path_to_string(&tp), "moonbitlang/core/builtin#Array");
    }

    // ========================================================================
    // Search Tests
    // ========================================================================

    #[test]
    fn test_build_search_entries() {
        let index = create_test_index();
        let entries = build_search_entries(&index);
        
        // Should have: 2 packages, 1 type, 2 methods, 1 typealias, 2 values
        assert!(entries.len() >= 8);
        
        let package_entries: Vec<_> = entries.iter()
            .filter(|e| e.kind == SearchEntryKind::Package)
            .collect();
        assert_eq!(package_entries.len(), 2);
        
        let type_entries: Vec<_> = entries.iter()
            .filter(|e| e.kind == SearchEntryKind::Type)
            .collect();
        assert_eq!(type_entries.len(), 1);
        assert_eq!(type_entries[0].name, "Array");
    }

    #[test]
    fn test_fuzzy_search_exact() {
        let index = create_test_index();
        let entries = build_search_entries(&index);
        
        let results = fuzzy_search(&entries, "Array", 10);
        assert!(!results.is_empty());
        assert_eq!(results[0].name, "Array");
    }

    #[test]
    fn test_fuzzy_search_prefix() {
        let index = create_test_index();
        let entries = build_search_entries(&index);
        
        let results = fuzzy_search(&entries, "Arr", 10);
        assert!(!results.is_empty());
        assert!(results[0].name.starts_with("Arr"));
    }

    #[test]
    fn test_fuzzy_search_contains() {
        let index = create_test_index();
        let entries = build_search_entries(&index);
        
        let results = fuzzy_search(&entries, "list", 10);
        assert!(!results.is_empty());
    }

    #[test]
    fn test_fuzzy_search_empty() {
        let index = create_test_index();
        let entries = build_search_entries(&index);
        
        let results = fuzzy_search(&entries, "", 10);
        assert!(results.is_empty());
    }

    // ========================================================================
    // Formatting Tests
    // ========================================================================

    #[test]
    fn test_strip_html_tags() {
        assert_eq!(
            strip_html_tags("<a href=\"test\">Hello</a> World"),
            "Hello World"
        );
        assert_eq!(
            strip_html_tags("No tags here"),
            "No tags here"
        );
        assert_eq!(
            strip_html_tags("<div><span>Nested</span></div>"),
            "Nested"
        );
    }

    #[test]
    fn test_format_docstring() {
        assert_eq!(
            format_docstring("  Hello  \n  World  "),
            "Hello\nWorld"
        );
        assert_eq!(
            format_docstring("Single line"),
            "Single line"
        );
    }
}

