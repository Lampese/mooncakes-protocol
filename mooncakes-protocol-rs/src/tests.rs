//! Integration tests for JSON parsing

use crate::types::*;

#[cfg(test)]
mod parsing_tests {
    use super::*;
    use serde_json::json;

    // ========================================================================
    // Location Tests
    // ========================================================================

    #[test]
    fn test_parse_loc() {
        let json = json!({
            "path": "moonbitlang/core/array",
            "file": "array.mbt",
            "line": 42,
            "column": 10
        });

        let loc: Loc = serde_json::from_value(json).unwrap();
        assert_eq!(loc.path, "moonbitlang/core/array");
        assert_eq!(loc.file, "array.mbt");
        assert_eq!(loc.line, 42);
        assert_eq!(loc.column, 10);
    }

    // ========================================================================
    // Stype Tests
    // ========================================================================

    #[test]
    fn test_parse_stype_constr() {
        let json = json!({
            "kind": "constr",
            "constructor": {
                "path": "moonbitlang/core/builtin",
                "name": "Array"
            },
            "arguments": [
                { "kind": "param", "name": "T" }
            ]
        });

        let stype: Stype = serde_json::from_value(json).unwrap();
        match stype {
            Stype::Constr { constructor, arguments } => {
                assert_eq!(constructor.name, "Array");
                assert_eq!(arguments.len(), 1);
            }
            _ => panic!("Expected Constr"),
        }
    }

    #[test]
    fn test_parse_stype_arrow() {
        let json = json!({
            "kind": "arrow",
            "parameters": [
                { "kind": "param", "name": "A" }
            ],
            "return_type": { "kind": "param", "name": "B" },
            "is_async": false
        });

        let stype: Stype = serde_json::from_value(json).unwrap();
        match stype {
            Stype::Arrow { parameters, is_async, .. } => {
                assert_eq!(parameters.len(), 1);
                assert!(!is_async);
            }
            _ => panic!("Expected Arrow"),
        }
    }

    #[test]
    fn test_parse_stype_param() {
        let json = json!({
            "kind": "param",
            "name": "T"
        });

        let stype: Stype = serde_json::from_value(json).unwrap();
        match stype {
            Stype::Param { name } => {
                assert_eq!(name, "T");
            }
            _ => panic!("Expected Param"),
        }
    }

    // ========================================================================
    // MetaInfo Tests
    // ========================================================================

    #[test]
    fn test_parse_meta_info() {
        let json = json!({
            "name": "moonbitlang/core",
            "version": "0.1.0",
            "license": "Apache-2.0",
            "keywords": ["core", "standard library"],
            "repository": "https://github.com/moonbitlang/core"
        });

        let meta: MetaInfo = serde_json::from_value(json).unwrap();
        assert_eq!(meta.name, "moonbitlang/core");
        assert_eq!(meta.version, "0.1.0");
        assert_eq!(meta.license, Some("Apache-2.0".to_string()));
        assert_eq!(meta.author(), "moonbitlang");
    }

    #[test]
    fn test_parse_meta_info_minimal() {
        let json = json!({
            "name": "test/pkg"
        });

        let meta: MetaInfo = serde_json::from_value(json).unwrap();
        assert_eq!(meta.name, "test/pkg");
        assert_eq!(meta.version, "");
        assert_eq!(meta.license, None);
    }

    // ========================================================================
    // Resource Tests
    // ========================================================================

    #[test]
    fn test_parse_module_resource() {
        let json = json!({
            "kind": "module",
            "readme_content": "# Test Module",
            "meta_info": {
                "name": "test/module",
                "version": "1.0.0"
            },
            "module_index": "test/module/module_index.json"
        });

        let resource: Resource = serde_json::from_value(json).unwrap();
        assert_eq!(resource.readme_content, "# Test Module");
        match resource.kind {
            ResourceKind::Module { meta_info, module_index } => {
                assert_eq!(meta_info.name, "test/module");
                assert_eq!(module_index, "test/module/module_index.json");
            }
            _ => panic!("Expected Module"),
        }
    }

    #[test]
    fn test_parse_package_resource() {
        let json = json!({
            "kind": "package",
            "readme_content": "# Test Package",
            "package_data": "test/module/pkg/package_data.json",
            "source_files": ["main.mbt", "utils.mbt"],
            "module_path": "test/module"
        });

        let resource: Resource = serde_json::from_value(json).unwrap();
        match resource.kind {
            ResourceKind::Package { source_files, module_path, .. } => {
                assert_eq!(source_files.len(), 2);
                assert_eq!(module_path, "test/module");
            }
            _ => panic!("Expected Package"),
        }
    }

    // ========================================================================
    // Documentation Tests
    // ========================================================================

    #[test]
    fn test_parse_value_doc() {
        let json = json!({
            "name": "push",
            "docstring": "Push an element",
            "signature": "fn push[T](self: Array[T], value: T) -> Unit",
            "loc": {
                "path": "moonbitlang/core/array",
                "file": "array.mbt",
                "line": 10,
                "column": 1
            }
        });

        let doc: ValueDoc = serde_json::from_value(json).unwrap();
        assert_eq!(doc.name, "push");
        assert!(!doc.docstring.is_empty());
    }

    #[test]
    fn test_parse_type_doc() {
        let json = json!({
            "name": "Array",
            "docstring": "Array type",
            "signature": "type Array[T]",
            "loc": {
                "path": "moonbitlang/core/array",
                "file": "array.mbt",
                "line": 1,
                "column": 1
            },
            "methods": [],
            "impls": []
        });

        let doc: TypeDoc = serde_json::from_value(json).unwrap();
        assert_eq!(doc.name, "Array");
    }

    // ========================================================================
    // Package Data Tests
    // ========================================================================

    #[test]
    fn test_parse_package_data() {
        let json = json!({
            "name": "moonbitlang/core/array",
            "types": [],
            "traits": [],
            "typealias": [],
            "values": [],
            "misc": []
        });

        let pkg: PackageData = serde_json::from_value(json).unwrap();
        assert_eq!(pkg.name, "moonbitlang/core/array");
    }

    // ========================================================================
    // Index Tests
    // ========================================================================

    #[test]
    fn test_parse_index_node() {
        let json = json!({
            "name": "moonbitlang",
            "package": null,
            "childs": [
                {
                    "name": "core",
                    "package": null,
                    "childs": [
                        {
                            "name": "array",
                            "package": {
                                "path": "moonbitlang/core/array",
                                "traits": [],
                                "types": [],
                                "typealias": [],
                                "values": ["new"],
                                "misc": []
                            },
                            "childs": []
                        }
                    ]
                }
            ]
        });

        let index: ModuleIndex = serde_json::from_value(json).unwrap();
        assert_eq!(index.name, "moonbitlang");
        assert_eq!(index.childs.len(), 1);
        
        let core = &index.childs[0];
        assert_eq!(core.name, "core");
        
        let array = &core.childs[0];
        assert!(array.package.is_some());
        assert_eq!(array.package.as_ref().unwrap().values, vec!["new"]);
    }

    // ========================================================================
    // API Type Tests
    // ========================================================================

    #[test]
    fn test_parse_module_summary() {
        let json = json!({
            "name": "test/module",
            "version": "1.0.0",
            "license": "MIT",
            "repository": "",
            "keywords": [],
            "description": "A test module",
            "is_new": true,
            "created_at": "2024-01-01T00:00:00Z"
        });

        let summary: ModuleSummary = serde_json::from_value(json).unwrap();
        assert_eq!(summary.name, "test/module");
        assert!(summary.is_new);
    }

    #[test]
    fn test_parse_statistics() {
        let json = json!({
            "total_modules": 100,
            "total_packages": 500,
            "total_lines": 100000
        });

        let stats: Statistics = serde_json::from_value(json).unwrap();
        assert_eq!(stats.total_modules, 100);
        assert_eq!(stats.total_packages, 500);
        assert_eq!(stats.total_lines, 100000);
    }

    #[test]
    fn test_parse_user_info() {
        let json = json!({
            "username": "moonbitlang",
            "avatar_url": "https://example.com/avatar.png",
            "modules": [
                { "name": "moonbitlang/core", "version": "0.1.0" }
            ]
        });

        let user: UserInfo = serde_json::from_value(json).unwrap();
        assert_eq!(user.username, "moonbitlang");
        assert_eq!(user.modules.len(), 1);
    }
}

