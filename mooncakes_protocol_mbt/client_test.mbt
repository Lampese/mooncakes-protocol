///|
#cfg(target="native")
async test "get_statistics returns valid data" {
  let client = MooncakesClient::new()
  let stats = client.get_statistics()
  assert_true(stats.total_modules > 0)
  assert_true(stats.total_packages > 0)
  assert_true(stats.total_lines > 0)
}

///|
#cfg(target="native")
async test "get_recent_modules returns non-empty list" {
  let client = MooncakesClient::new()
  let modules = client.get_recent_modules()
  assert_true(modules.length() > 0)
  // Check first module has required fields
  let first = modules[0]
  assert_true(first.name.length() > 0)
  assert_true(first.version.length() > 0)
}

///|
#cfg(target="native")
async test "get_resource for moonbitlang/core" {
  let client = MooncakesClient::new()
  let resource = client.get_resource("moonbitlang/core")
  // Should be a module type
  assert_eq(resource.kind, "module")
  assert_true(resource.meta_info is Some(_))
  assert_true(resource.readme_content.length() > 0)
}

///|
#cfg(target="native")
async test "get_module_index for moonbitlang/core" {
  let client = MooncakesClient::new()
  let index = client.get_module_index("moonbitlang/core")
  // Root node name is "moonbitlang", not "moonbitlang/core"
  assert_eq(index.name, "moonbitlang")
  assert_true(index.childs.length() > 0)
  // Should have some packages
  let paths = get_all_package_paths(index)
  assert_true(paths.length() > 10)
}

///|
#cfg(target="native")
async test "get_package_data for moonbitlang/core/array" {
  let client = MooncakesClient::new()
  let pkg = client.get_package_data("moonbitlang/core/array")
  assert_true(pkg.name.length() > 0)
  // Array package should have type_aliases (View)
  assert_true(pkg.type_aliases.length() > 0 || pkg.values.length() > 0)
}

///|
#cfg(target="native")
async test "get_readme for moonbitlang/core" {
  let client = MooncakesClient::new()
  let readme = client.get_readme("moonbitlang/core")
  assert_true(readme.length() > 0)
  assert_true(readme.contains("moonbitlang/core"))
}

///|
#cfg(target="native")
async test "get_package_data_batch" {
  let client = MooncakesClient::new()
  let paths : Array[String] = [
    "moonbitlang/core/array", "moonbitlang/core/string",
  ]
  let packages = client.get_package_data_batch(paths)
  assert_eq(packages.length(), 2)
  assert_true(packages.get("moonbitlang/core/array") is Some(_))
  assert_true(packages.get("moonbitlang/core/string") is Some(_))
}

///|
#cfg(target="native")
async test "convenience function get_statistics" {
  let stats = get_statistics()
  assert_true(stats.total_modules > 0)
}

///|
#cfg(target="native")
async test "convenience function get_module_index" {
  let index = get_module_index("moonbitlang/core")
  // Root node name is "moonbitlang"
  assert_eq(index.name, "moonbitlang")
}

///|
#cfg(target="native")
async test "end-to-end: fetch index and build search entries" {
  let client = MooncakesClient::new()
  let _index = client.get_module_index("moonbitlang/core")

  // Get a specific package
  let pkg = client.get_package_data("moonbitlang/core/array")

  // Build search entries
  let entries = build_search_entries(pkg, "moonbitlang/core/array")
  assert_true(entries.length() > 0)

  // Fuzzy search for "zip"
  let results = fuzzy_search(entries, "zip", 10)
  assert_true(results.length() > 0)
}
