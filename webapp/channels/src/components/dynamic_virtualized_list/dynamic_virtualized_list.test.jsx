// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

/* eslint-disable no-underscore-dangle */

import {DynamicVirtualizedList} from './index';

describe('DynamicVirtualizedList.getScrollPosition', () => {
    // Newest first, as in the post list. Offsets run from the top (oldest) down.
    const itemData = ['post1', 'date-1', 'post2', 'post3'];
    const sizes = {post3: 100, post2: 50, 'date-1': 30, post1: 80};
    const offsets = {post3: 0, post2: 100, 'date-1': 150, post1: 180};

    const makeList = ({scrollTop, scrolledToInitIndex = true}) => {
        const list = new DynamicVirtualizedList({itemData, height: 100});
        list.state = {...list.state, scrolledToInitIndex};
        list._listMetaData = {...list._listMetaData, itemSizeMap: {...sizes}, itemOffsetMap: {...offsets}, totalMeasuredSize: 260};
        list._outerRef = {scrollTop, scrollHeight: 260, clientHeight: 100};
        return list;
    };
    const isPost = (id) => id.startsWith('post');

    test('returns null before the initial scroll', () => {
        expect(makeList({scrollTop: 0, scrolledToInitIndex: false}).getScrollPosition(isPost)).toBeNull();
    });

    test('anchors to the row at the top of the view', () => {
        expect(makeList({scrollTop: 120}).getScrollPosition(isPost)).toEqual({atBottom: false, itemId: 'post2', offsetFromItem: 20});
    });

    test('skips rows that cannot be anchored to, giving a negative offset', () => {
        expect(makeList({scrollTop: 160}).getScrollPosition(isPost)).toEqual({atBottom: true, itemId: 'post1', offsetFromItem: -20});
    });

    test('reports being at the bottom', () => {
        expect(makeList({scrollTop: 155}).getScrollPosition(isPost).atBottom).toBe(true);
        expect(makeList({scrollTop: 140}).getScrollPosition(isPost).atBottom).toBe(false);
    });

    test('returns no anchor when there is nothing to anchor to', () => {
        expect(makeList({scrollTop: 0}).getScrollPosition(() => false)).toEqual({atBottom: false, itemId: null, offsetFromItem: 0});
    });
});
