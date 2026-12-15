// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Remembers where the main post list was scrolled in each channel, so that switching to another
// channel and back returns you to the same place. Kept in memory only: a reload forgets it.

export const ReturnWithNewMessages = {

    // Land on the "new messages" line, as Mattermost does when you open a channel with unreads.
    NEW_MESSAGES_LINE: 'new_messages_line',

    // Land at the bottom of the channel, below the new messages.
    NEW_BOTTOM: 'new_bottom',
} as const;

export type ReturnWithNewMessagesTarget = typeof ReturnWithNewMessages[keyof typeof ReturnWithNewMessages];

/**
 * Where to land when you come back to a channel in which you had been scrolled to the bottom, and
 * new messages have arrived while you were away. Change this one line to switch the behaviour.
 *
 * In every other case the choice is fixed: if you had scrolled up you come back to where you were,
 * and if you had been at the bottom with nothing new since, you come back to the bottom.
 */
export const RETURN_AT_BOTTOM_WITH_NEW_MESSAGES: ReturnWithNewMessagesTarget = ReturnWithNewMessages.NEW_MESSAGES_LINE;

export type SavedScrollPosition = {
    atBottom: true;

    // The newest post in the channel when you left, so that we can tell whether anything arrived since.
    latestPostId: string;
} | {
    atBottom: false;

    // A post near the top of the view when you left, and how far below that post's top edge the top
    // of the view was. Restoring by post rather than by raw scrollTop survives the list remeasuring
    // its rows, which it does lazily and from scratch on every mount.
    anchorPostId: string;
    offsetFromAnchor: number;
};

export type ScrollTarget = {
    index: number;
    position: 'start' | 'end' | 'center';
    offset?: number;
};

const savedPositions = new Map<string, SavedScrollPosition>();

export function saveScrollPosition(channelId: string, position: SavedScrollPosition) {
    savedPositions.set(channelId, position);
}

export function getSavedScrollPosition(channelId: string): SavedScrollPosition | undefined {
    return savedPositions.get(channelId);
}

export function clearSavedScrollPosition(channelId: string) {
    savedPositions.delete(channelId);
}

export function clearAllSavedScrollPositions() {
    savedPositions.clear();
}

/**
 * Decides where the post list should land given the position saved for the channel. Returns null
 * when the saved position doesn't settle it, in which case the list falls back to its usual choice
 * (the "new messages" line if there is one, otherwise the bottom).
 *
 * listIds are the rows of the list, newest first; latestPostId is the newest post among them.
 */
export function getScrollTargetForSavedPosition(
    saved: SavedScrollPosition | undefined,
    listIds: string[],
    latestPostId: string,
    whenNewMessages: ReturnWithNewMessagesTarget = RETURN_AT_BOTTOM_WITH_NEW_MESSAGES,
): ScrollTarget | null {
    if (!saved) {
        return null;
    }

    if (saved.atBottom) {
        const newMessagesArrived = Boolean(latestPostId) && latestPostId !== saved.latestPostId;
        if (newMessagesArrived && whenNewMessages === ReturnWithNewMessages.NEW_MESSAGES_LINE) {
            return null;
        }
        return {index: 0, position: 'end'};
    }

    const anchorIndex = listIds.indexOf(saved.anchorPostId);
    if (anchorIndex === -1) {
        // The post is no longer loaded (or was deleted), so we can't find our place.
        return null;
    }
    return {index: anchorIndex, position: 'start', offset: saved.offsetFromAnchor};
}
