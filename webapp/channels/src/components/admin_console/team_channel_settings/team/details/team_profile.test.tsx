// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {TestHelper} from 'utils/test_helper';

import {TeamProfile} from './team_profile';

describe('admin_console/team_channel_settings/team/TeamProfile', () => {
    const baseProps = {
        team: TestHelper.getTeamMock({display_name: 'Team Name', description: 'My team purpose'}),
        onToggleArchive: jest.fn(),
        isArchived: false,
    };

    test('should show the team details and an archive button', async () => {
        const {container} = renderWithContext(<TeamProfile {...baseProps}/>);

        expect(container).toHaveTextContent('Team Name');
        expect(container).toHaveTextContent('My team purpose');

        await userEvent.click(screen.getByRole('button', {name: 'Archive Team'}));
        expect(baseProps.onToggleArchive).toHaveBeenCalled();
    });

    test('should offer to unarchive an archived team', () => {
        renderWithContext(
            <TeamProfile
                {...baseProps}
                isArchived={true}
            />,
        );

        expect(screen.getByRole('button', {name: 'Unarchive Team'})).toBeEnabled();
        expect(screen.queryByText('View upgrade options')).not.toBeInTheDocument();
    });
});
