# Mooncakes Protocol (Rust)

Rust protocol library for accessing mooncakes.io website content and package data.

## Installation

```toml
[dependencies]
mooncakes-protocol = { version = "0.1.0", features = ["client"] }
```

## Features

- Get module list and statistics
- Get module/package details
- Parse package documentation data (types, traits, functions, etc.)
- Support nested module structures
- Batch fetch multiple packages
- Download full module data recursively

## Usage

```rust
use mooncakes_protocol::{MooncakesClient, get_all_package_paths, build_search_entries, fuzzy_search};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = MooncakesClient::new();
    
    // Get statistics
    let stats = client.get_statistics().await?;
    println!("Total modules: {}", stats.total_modules);
    
    // Get module index
    let index = client.get_module_index("moonbitlang/core").await?;
    
    // Get all package paths
    let paths = get_all_package_paths(&index);
    
    // Batch fetch packages
    let packages = client.get_package_data_batch(&paths, None).await?;
    
    // Build search entries
    let entries = build_search_entries(&index, &packages);
    
    // Fuzzy search
    let results = fuzzy_search(&entries, "array");
    for entry in results.iter().take(5) {
        println!("{}: {}", entry.name, entry.kind);
    }
    
    Ok(())
}
```

## API

### Client Methods

| Method | Description |
|--------|-------------|
| `get_recent_modules` | Get recently updated modules |
| `get_all_modules` | Get all modules |
| `get_statistics` | Get registry statistics |
| `get_user` | Get user information |
| `get_resource` | Get module/package resource |
| `get_package_data` | Get package documentation |
| `get_module_index` | Get module index tree |
| `get_readme` | Get module README |
| `get_package_data_batch` | Batch fetch multiple packages |
| `get_full_module_data` | Download complete module data |

### Utility Functions

| Function | Description |
|----------|-------------|
| `traverse_module_index` | Iterate all nodes |
| `get_package_nodes` | Get nodes with package data |
| `get_all_package_paths` | Extract all package paths |
| `find_node_by_path` | Find node by path |
| `get_descendant_packages` | Get nested packages |
| `get_child_packages` | Get direct children |
| `build_search_entries` | Build searchable entries |
| `fuzzy_search` | Fuzzy text search |
| `stype_to_string` | Convert type to string |

## License

Apache-2.0

