# Mooncakes Protocol

Protocol libraries for accessing [mooncakes.io](https://mooncakes.io) - the official package registry for [MoonBit](https://www.moonbitlang.com/).

## Implementations

- [TypeScript](./mooncakes-protocol/) - `mooncakes-protocol`
- [Rust](./mooncakes-protocol-rs/) - `mooncakes-protocol`
- [MoonBit](./mooncakes_protocol_mbt/) - `Lampese/mooncakes_protocol`

---

## TypeScript

### Installation

```bash
npm install mooncakes-protocol
```

### Example

```typescript
import { MooncakesClient, getAllPackagePaths } from 'mooncakes-protocol';

const client = new MooncakesClient();
const index = await client.getModuleIndex('moonbitlang/core');
const paths = getAllPackagePaths(index);

for (const path of paths) {
  const pkg = await client.getPackageData(path);
  console.log(`${pkg.name}: ${pkg.types.length} types, ${pkg.values.length} values`);
}
```

📖 [Full Documentation](./mooncakes-protocol/README.md)

---

## Rust

### Installation

```toml
[dependencies]
mooncakes-protocol = { version = "0.1.0", features = ["client"] }
```

### Example

```rust
use mooncakes_protocol::{MooncakesClient, get_all_package_paths};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = MooncakesClient::new();
    let index = client.get_module_index("moonbitlang/core").await?;
    let paths = get_all_package_paths(&index);
    
    for path in &paths {
        let pkg = client.get_package_data(path).await?;
        println!("{}: {} types, {} values", pkg.name, pkg.types.len(), pkg.values.len());
    }
    Ok(())
}
```

📖 [Full Documentation](./mooncakes-protocol-rs/README.md)

---

## MoonBit

### Installation

```bash
moon add Lampese/mooncakes_protocol
```

### Example

```moonbit
import Lampese/mooncakes_protocol { MooncakesClient, get_all_package_paths }

async fn main {
  let client = MooncakesClient::new("https://mooncakes.io")
  let index = client.get_module_index("moonbitlang/core")
  let paths = get_all_package_paths(index)
  
  for path in paths {
    let pkg = client.get_package_data(path)
    println("Package: \{pkg.name}")
  }
}
```

📖 [Full Documentation](./mooncakes_protocol_mbt/README.md)
