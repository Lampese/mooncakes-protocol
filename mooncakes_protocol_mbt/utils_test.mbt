///|
test "type_path_to_string with path" {
  let tp = TypePath::{ path: "moonbitlang/core", name: "Array" }
  inspect(type_path_to_string(tp), content="@moonbitlang/core.Array")
}

///|
test "type_path_to_string without path" {
  let tp = TypePath::{ path: "", name: "Int" }
  inspect(type_path_to_string(tp), content="Int")
}

///|
test "stype_to_string for Constr" {
  let stype = Stype::Constr(
    constr=TypePath::{ path: "moonbitlang/core", name: "Array" },
    arguments=[Stype::Path(path="", name="Int")],
  )
  inspect(stype_to_string(stype), content="@moonbitlang/core.Array[Int]")
}

///|
test "stype_to_string for Arrow" {
  let stype = Stype::Arrow(
    parameters=[Stype::Path(path="", name="Int")],
    return_type=Stype::Path(path="", name="String"),
    error_type=None,
    is_async=false,
  )
  inspect(stype_to_string(stype), content="(Int) -> String")
}

///|
test "stype_to_string for async Arrow" {
  let stype = Stype::Arrow(
    parameters=[Stype::Path(path="", name="Int")],
    return_type=Stype::Path(path="", name="String"),
    error_type=Some(Stype::Path(path="", name="Error")),
    is_async=true,
  )
  inspect(stype_to_string(stype), content="async (Int) -> String raise(Error)")
}

///|
test "strip_html_tags" {
  inspect(strip_html_tags("<p>Hello <b>world</b></p>"), content="Hello world")
}

///|
test "format_docstring" {
  inspect(format_docstring("  <p>Hello</p>  \n"), content="Hello")
}

///|
test "traverse_module_index" {
  let index = IndexNode::{
    name: "core",
    pkg: None,
    childs: [
      IndexNode::{
        name: "array",
        pkg: Some(PackageIndex::{
          path: "moonbitlang/core/array",
          traits: [],
          types: [],
          type_aliases: [],
          values: [],
          misc: [],
        }),
        childs: [],
      },
    ],
  }
  let paths : Array[String] = []
  traverse_module_index(index, fn(_node, path) { paths.push(path) })
  inspect(paths, content="[\"core\", \"core/array\"]")
}

///|
test "find_node_by_path" {
  let index = IndexNode::{
    name: "core",
    pkg: None,
    childs: [
      IndexNode::{
        name: "array",
        pkg: Some(PackageIndex::{
          path: "moonbitlang/core/array",
          traits: [],
          types: [],
          type_aliases: [],
          values: [],
          misc: [],
        }),
        childs: [],
      },
    ],
  }
  let found = find_node_by_path(index, "core/array")
  assert_true(found is Some(_))
  assert_eq(found.unwrap().name, "array")
}

///|
test "get_all_package_paths" {
  let index = IndexNode::{
    name: "core",
    pkg: Some(PackageIndex::{
      path: "moonbitlang/core",
      traits: [],
      types: [],
      type_aliases: [],
      values: [],
      misc: [],
    }),
    childs: [
      IndexNode::{
        name: "array",
        pkg: Some(PackageIndex::{
          path: "moonbitlang/core/array",
          traits: [],
          types: [],
          type_aliases: [],
          values: [],
          misc: [],
        }),
        childs: [],
      },
    ],
  }
  let paths = get_all_package_paths(index)
  inspect(paths, content="[\"moonbitlang/core\", \"moonbitlang/core/array\"]")
}

///|
test "get_descendant_packages" {
  let index = IndexNode::{
    name: "core",
    pkg: Some(PackageIndex::{
      path: "moonbitlang/core",
      traits: [],
      types: [],
      type_aliases: [],
      values: [],
      misc: [],
    }),
    childs: [
      IndexNode::{
        name: "array",
        pkg: Some(PackageIndex::{
          path: "moonbitlang/core/array",
          traits: [],
          types: [],
          type_aliases: [],
          values: [],
          misc: [],
        }),
        childs: [],
      },
    ],
  }
  let packages = get_descendant_packages(index)
  assert_eq(packages.length(), 2)
}

///|
test "get_child_packages" {
  let index = IndexNode::{
    name: "core",
    pkg: Some(PackageIndex::{
      path: "moonbitlang/core",
      traits: [],
      types: [],
      type_aliases: [],
      values: [],
      misc: [],
    }),
    childs: [
      IndexNode::{
        name: "array",
        pkg: Some(PackageIndex::{
          path: "moonbitlang/core/array",
          traits: [],
          types: [],
          type_aliases: [],
          values: [],
          misc: [],
        }),
        childs: [],
      },
    ],
  }
  let packages = get_child_packages(index)
  assert_eq(packages.length(), 1)
  assert_eq(packages[0].path, "moonbitlang/core/array")
}

///|
test "fuzzy_search" {
  let entries : Array[SearchEntry] = [
    SearchEntry::{
      name: "Array",
      path: "moonbitlang/core",
      kind: "type",
      signature: None,
    },
    SearchEntry::{
      name: "array_push",
      path: "moonbitlang/core",
      kind: "value",
      signature: None,
    },
    SearchEntry::{
      name: "Map",
      path: "moonbitlang/core",
      kind: "type",
      signature: None,
    },
  ]
  let results = fuzzy_search(entries, "arr", 10)
  assert_eq(results.length(), 2)
}
