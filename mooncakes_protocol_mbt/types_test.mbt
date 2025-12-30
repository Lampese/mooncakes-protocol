///|
test "Loc can be serialized and deserialized" {
  let loc = Loc::{
    path: "moonbitlang/core",
    file: "array.mbt",
    line: 10,
    column: 5,
  }
  let json = loc.to_json()
  let decoded : Loc = @json.from_json(json)
  assert_eq(loc, decoded)
}

///|
test "TypePath can be serialized and deserialized" {
  let tp = TypePath::{ path: "moonbitlang/core", name: "Array" }
  let json = tp.to_json()
  let decoded : TypePath = @json.from_json(json)
  assert_eq(tp, decoded)
}

///|
test "Stype Constr can be serialized and deserialized" {
  let stype = Stype::Constr(
    constr=TypePath::{ path: "moonbitlang/core", name: "Array" },
    arguments=[Stype::Path(path="", name="Int")],
  )
  let json = stype.to_json()
  let decoded : Stype = @json.from_json(json)
  assert_eq(stype, decoded)
}

///|
test "Stype Arrow can be serialized and deserialized" {
  let stype = Stype::Arrow(
    parameters=[Stype::Path(path="", name="Int")],
    return_type=Stype::Path(path="", name="String"),
    error_type=None,
    is_async=false,
  )
  let json = stype.to_json()
  let decoded : Stype = @json.from_json(json)
  assert_eq(stype, decoded)
}

///|
test "MetaInfo can be serialized and deserialized" {
  let meta = MetaInfo::{
    name: "moonbitlang/core",
    version: "0.1.0",
    license: Some("Apache-2.0"),
    keywords: ["core", "stdlib"],
    repository: Some("https://github.com/moonbitlang/core"),
  }
  let json = meta.to_json()
  let decoded : MetaInfo = @json.from_json(json)
  assert_eq(meta, decoded)
}

///|
test "IndexNode can be serialized and deserialized from actual JSON format" {
  // Test deserialization from actual JSON format with "package" field
  let json_str =
    #|{"name": "core", "package": {"path": "moonbitlang/core", "traits": [], "types": [], "typealias": [], "values": ["fib"], "misc": []}, "childs": []}
  let json = @json.parse(json_str)
  let node : IndexNode = @json.from_json(json)
  assert_eq(node.name, "core")
  assert_true(node.pkg is Some(_))
  assert_eq(node.pkg.unwrap().path, "moonbitlang/core")
}

///|
test "PackageData can be serialized and deserialized" {
  let pkg = PackageData::{
    name: "moonbitlang/core/array",
    types: [],
    traits: [],
    type_aliases: [],
    errors: [],
    values: [],
    misc: [],
  }
  let json = pkg.to_json()
  let decoded : PackageData = @json.from_json(json)
  assert_eq(pkg, decoded)
}

///|
test "PackageIndex with typealias JSON field" {
  // Test that we can parse JSON with "typealias" field
  let json_str =
    #|{"path": "test", "traits": [], "types": [], "typealias": ["Foo"], "values": [], "misc": []}
  let json = @json.parse(json_str)
  let pkg : PackageIndex = @json.from_json(json)
  assert_eq(pkg.type_aliases, ["Foo"])
}

///|
test "PackageData with typealias JSON field" {
  // Test that we can parse JSON with "typealias" field
  let json_str =
    #|{"name": "test", "types": [], "traits": [], "typealias": [], "errors": [], "values": [], "misc": []}
  let json = @json.parse(json_str)
  let pkg : PackageData = @json.from_json(json)
  assert_eq(pkg.name, "test")
}
