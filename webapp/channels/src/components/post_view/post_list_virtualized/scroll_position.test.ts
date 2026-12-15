// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {
    RETURN_AT_BOTTOM_WITH_NEW_MESSAGES,
    ReturnWithNewMessages,
    clearAllSavedScrollPositions,
    clearSavedScrollPosition,
    getSavedScrollPosition,
    getScrollTargetForSavedPosition,
    saveScrollPosition,
} from './scroll_position';

describe('scroll_position', () => {
    beforeEach(() => {
        clearAllSavedScrollPositions();
    });

    test('defaults to landing on the new messages line', () => {
        expect(RETURN_AT_BOTTOM_WITH_NEW_MESSAGES).toBe(ReturnWithNewMessages.NEW_MESSAGES_LINE);
    });

    test('saves, reads and clears per channel', () => {
        saveScrollPosition('channel1', {atBottom: true, latestPostId: 'post1'});
        saveScrollPosition('channel2', {atBottom: false, anchorPostId: 'post9', offsetFromAnchor: 12});

        expect(getSavedScrollPosition('channel1')).toEqual({atBottom: true, latestPostId: 'post1'});
        expect(getSavedScrollPosition('channel2')).toEqual({atBottom: false, anchorPostId: 'post9', offsetFromAnchor: 12});

        clearSavedScrollPosition('channel1');
        expect(getSavedScrollPosition('channel1')).toBeUndefined();
        expect(getSavedScrollPosition('channel2')).toBeDefined();
    });

    describe('getScrollTargetForSavedPosition', () => {
        const listIds = ['post1', 'post2', 'post3', 'post4'];

        for (const setting of Object.values(ReturnWithNewMessages)) {
            describe(`with the switch set to ${setting}`, () => {
                test('returns null when nothing was saved', () => {
                    expect(getScrollTargetForSavedPosition(undefined, listIds, 'post1', setting)).toBeNull();
                });

                test('returns to the saved post and offset when scrolled up', () => {
                    const saved = {atBottom: false as const, anchorPostId: 'post3', offsetFromAnchor: 25};
                    expect(getScrollTargetForSavedPosition(saved, listIds, 'post1', setting)).toEqual({index: 2, position: 'start', offset: 25});
                });

                test('returns to the saved post even when new messages arrived', () => {
                    const saved = {atBottom: false as const, anchorPostId: 'post3', offsetFromAnchor: -10};
                    expect(getScrollTargetForSavedPosition(saved, ['new1', ...listIds], 'new1', setting)).toEqual({index: 3, position: 'start', offset: -10});
                });

                test('falls back when the saved post is no longer in the list', () => {
                    const saved = {atBottom: false as const, anchorPostId: 'gone', offsetFromAnchor: 0};
                    expect(getScrollTargetForSavedPosition(saved, listIds, 'post1', setting)).toBeNull();
                });

                test('returns to the bottom when at the bottom and nothing new arrived', () => {
                    const saved = {atBottom: true as const, latestPostId: 'post1'};
                    expect(getScrollTargetForSavedPosition(saved, listIds, 'post1', setting)).toEqual({index: 0, position: 'end'});
                });
            });
        }

        test('at the bottom with new messages, NEW_MESSAGES_LINE falls back to the usual new messages line', () => {
            const saved = {atBottom: true as const, latestPostId: 'post2'};
            expect(getScrollTargetForSavedPosition(saved, listIds, 'post1', ReturnWithNewMessages.NEW_MESSAGES_LINE)).toBeNull();
        });

        test('at the bottom with new messages, NEW_BOTTOM goes to the new bottom', () => {
            const saved = {atBottom: true as const, latestPostId: 'post2'};
            expect(getScrollTargetForSavedPosition(saved, listIds, 'post1', ReturnWithNewMessages.NEW_BOTTOM)).toEqual({index: 0, position: 'end'});
        });
    });
});
