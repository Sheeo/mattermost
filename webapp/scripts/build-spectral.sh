#!/usr/bin/env bash
# Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
# See LICENSE.txt for license information.

# Build the production webapp the way we deploy it: build the workspace
# packages one at a time, then bundle channels with webpack.spectral.config.js
# (which disables image-webpack-loader). Output lands in webapp/channels/dist.
# Requires Node 26 and npm 11 with dependencies installed in webapp/.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEBAPP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
CHANNELS_DIR="${WEBAPP_DIR}/channels"

echo "=== Building workspace @mattermost/types ==="
rm -f "${WEBAPP_DIR}/platform/types/tsconfig.tsbuildinfo"
(cd "${WEBAPP_DIR}" && npm run build --workspace=platform/types)

echo "=== Building workspace @mattermost/client ==="
rm -f "${WEBAPP_DIR}/platform/client/tsconfig.build.tsbuildinfo"
(cd "${WEBAPP_DIR}" && npm run build --workspace=platform/client)

echo "=== Building workspace @mattermost/components ==="
rm -rf "${WEBAPP_DIR}/platform/components/.rollup.cache"
rm -f "${WEBAPP_DIR}/platform/components/tsconfig.tsbuildinfo"
(cd "${WEBAPP_DIR}" && npm run build --workspace=platform/components)

echo "=== Building channels webapp ==="
cd "${CHANNELS_DIR}"
NODE_ENV=production npx webpack --config webpack.spectral.config.js

echo "=== Done: ${CHANNELS_DIR}/dist ==="
