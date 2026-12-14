// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export type ExternalLinkQueryParams = {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_content?: string;
    userId?: string;
}

// Links are passed through unchanged: this fork does not add user, server or campaign
// tracking parameters to outbound links. The hook is kept so call sites stay unchanged.
export function useExternalLink(href: string, location: string = '', overwriteQueryParams: ExternalLinkQueryParams = {}): [string, Record<string, string>] { // eslint-disable-line @typescript-eslint/no-unused-vars
    return [href, {}];
}
