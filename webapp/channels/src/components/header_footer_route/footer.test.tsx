// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {renderWithContext, screen} from 'tests/react_testing_utils';
import {SOURCE_CODE_URL} from 'utils/constants';

import Footer from './footer';

describe('components/header_footer_route/Footer', () => {
    test('should link to the source code even when no other links are configured', () => {
        renderWithContext(<Footer/>, {entities: {general: {config: {}}}});

        expect(screen.getByRole('link', {name: 'Source code'})).toHaveAttribute('href', SOURCE_CODE_URL);
    });

    test('should show the source code link alongside the configured links', () => {
        renderWithContext(<Footer/>, {
            entities: {
                general: {
                    config: {
                        AboutLink: 'https://example.com/about',
                        PrivacyPolicyLink: 'https://example.com/privacy',
                    },
                },
            },
        });

        expect(screen.getByRole('link', {name: 'About'})).toHaveAttribute('href', 'https://example.com/about');
        expect(screen.getByRole('link', {name: 'Privacy Policy'})).toHaveAttribute('href', 'https://example.com/privacy');
        expect(screen.getByRole('link', {name: 'Source code'})).toHaveAttribute('href', SOURCE_CODE_URL);
    });
});
