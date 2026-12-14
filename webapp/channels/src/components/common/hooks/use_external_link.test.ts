// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {useExternalLink} from './use_external_link';

describe('useExternalLink', () => {
    it.each([
        'https://www.someLink.com/something?query1=2#anchor',
        'https://mattermost.com/some/url?utm_source=x',
        'mailto:someone@example.com',
    ])('returns %s unchanged with no tracking parameters', (url) => {
        const [href, queryParams] = useExternalLink(url, 'some location', {utm_source: 'something'});
        expect(href).toEqual(url);
        expect(queryParams).toEqual({});
    });
});
