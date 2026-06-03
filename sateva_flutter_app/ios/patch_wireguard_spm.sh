#!/bin/sh
set -eu

patch_checkout() {
  checkout="$1"
  header="$checkout/Sources/WireGuardKitC/WireGuardKitC.h"

  if [ ! -f "$header" ]; then
    return 0
  fi

  if grep -q '#include <sys/types.h>' "$header"; then
    return 0
  fi

  tmp="${header}.tmp"
  {
    printf '#include <sys/types.h>\n'
    cat "$header"
  } > "$tmp"
  mv "$tmp" "$header"
  echo "Patched WireGuardKitC.h for Xcode unsigned_types imports: $header"
}

if [ -n "${BUILD_DIR:-}" ]; then
  patch_checkout "${BUILD_DIR%/Build/*}/SourcePackages/checkouts/wireguard-apple"
fi

for checkout in \
  "$HOME"/Library/Developer/Xcode/DerivedData/*/SourcePackages/checkouts/wireguard-apple \
  /Volumes/SSD/Xcode/DerivedData/*/SourcePackages/checkouts/wireguard-apple
do
  if [ -d "$checkout" ]; then
    patch_checkout "$checkout"
  fi
done
