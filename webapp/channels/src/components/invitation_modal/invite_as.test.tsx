// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {renderWithContext, screen} from 'tests/react_testing_utils';

import InviteAs, {InviteType} from './invite_as';

describe('components/invitation_modal/invite_as', () => {
    const props = {
        setInviteAs: jest.fn(),
        inviteType: InviteType.MEMBER,
        titleClass: 'title',
        canInviteGuests: true,
    };

    test('shows the radio buttons', () => {
        renderWithContext(<InviteAs {...props}/>);

        expect(screen.getByTestId('inviteMembersLink')).toBeInTheDocument();
        expect(screen.getByTestId('inviteGuestLink')).toBeInTheDocument();
    });

    test('guest radio-button is enabled without a licence when canInviteGuests is true', () => {
        const {container} = renderWithContext(<InviteAs {...props}/>);

        expect(container.querySelector('input[value="GUEST"]')).not.toBeDisabled();
        expect(screen.queryByText('Upgrade')).not.toBeInTheDocument();
    });

    test('guest radio-button is disabled when canInviteGuests is false', () => {
        const {container} = renderWithContext(
            <InviteAs
                {...props}
                canInviteGuests={false}
            />,
        );

        expect(container.querySelector('input[value="GUEST"]')).toBeDisabled();
    });
});
