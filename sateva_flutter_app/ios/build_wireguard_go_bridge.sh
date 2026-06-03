#!/bin/sh
set -eu

wireguard_go_suffix="checkouts/wireguard-apple/Sources/WireGuardKitGo"

try_source_packages_dir() {
  if [ -z "$1" ]; then
    return 1
  fi

  candidate="$1/$wireguard_go_suffix"
  if [ -d "$candidate" ]; then
    printf '%s\n' "$candidate"
    return 0
  fi

  return 1
}

find_wireguard_go_dir() {
  if [ -n "${CLONED_SOURCE_PACKAGES_DIR_PATH:-}" ]; then
    try_source_packages_dir "$CLONED_SOURCE_PACKAGES_DIR_PATH" && return 0
  fi

  if [ -n "${BUILD_ROOT:-}" ]; then
    try_source_packages_dir "$BUILD_ROOT/SourcePackages" && return 0
  fi

  if [ -n "${BUILD_DIR:-}" ]; then
    try_source_packages_dir "$BUILD_DIR/SourcePackages" && return 0

    case "$BUILD_DIR" in
      */Build/*)
        try_source_packages_dir "${BUILD_DIR%/Build/*}/SourcePackages" && return 0
        ;;
    esac
  fi

  if [ -n "${SRCROOT:-}" ]; then
    try_source_packages_dir "$SRCROOT/../build/ios/SourcePackages" && return 0
  fi

  for source_packages_dir in \
    "$HOME"/Library/Developer/Xcode/DerivedData/*/SourcePackages \
    /Volumes/SSD/Xcode/DerivedData/*/SourcePackages
  do
    try_source_packages_dir "$source_packages_dir" && return 0
  done

  return 1
}

WG_GO_DIR="$(find_wireguard_go_dir || true)"
if [ -z "$WG_GO_DIR" ]; then
  echo "error: WireGuardKitGo checkout not found in SwiftPM SourcePackages." >&2
  exit 1
fi

echo "Building WireGuardKitGo from $WG_GO_DIR"
cd "$WG_GO_DIR"

# The pinned wireguard-apple tag uses 2021 x/net sources that linkname
# syscall.recvmsg, which fails with current Go toolchains during iOS builds.
if ! grep -q 'golang.org/x/net v0.34.0' go.mod; then
  chmod u+w go.mod go.sum 2>/dev/null || true
  go mod edit -require=golang.org/x/sys@v0.29.0
  go mod edit -require=golang.org/x/net@v0.34.0
  go mod edit -require=golang.org/x/crypto@v0.32.0
  go mod tidy
fi

make GOOS_iphonesimulator=ios "${ACTION:-build}"
