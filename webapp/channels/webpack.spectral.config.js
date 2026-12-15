// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Spectral wrapper around the channels webpack config. Our builds skip image
// optimisation because the image-webpack-loader optimiser binaries (mozjpeg,
// optipng, gifsicle, ...) are not available here. Disabling the loader changes
// the emitted image assets and therefore their content hashes compared with
// an upstream build.
const base = require('./webpack.config.js');

module.exports = async () => {
    const config = typeof base === 'function' ? await base() : base;
    for (const rule of config.module.rules) {
        for (const use of [].concat(rule.use || [])) {
            if (use && use.loader === 'image-webpack-loader') {
                use.options = {...use.options, disable: true};
            }
        }
    }
    return config;
};
