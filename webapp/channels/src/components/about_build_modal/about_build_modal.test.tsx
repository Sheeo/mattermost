// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

import type {ClientConfig} from '@mattermost/types/config';

import AboutBuildModal from 'components/about_build_modal/about_build_modal';

import {renderWithContext, screen, userEvent} from 'tests/react_testing_utils';
import {AboutLinks, SOURCE_CODE_URL} from 'utils/constants';

describe('components/AboutBuildModal', () => {
    const config: Partial<ClientConfig> = {
        BuildEnterpriseReady: 'false',
        Version: '3.6.0',
        SchemaVersion: '77',
        BuildNumber: '123456',
        SQLDriverName: 'Postgres',
        BuildHash: 'abcdef1234567890',
        BuildHashEnterprise: '',
        BuildDate: '21 January 2017',
        TermsOfServiceLink: AboutLinks.TERMS_OF_SERVICE,
        PrivacyPolicyLink: AboutLinks.PRIVACY_POLICY,
    };

    function renderAboutBuildModal(props: Partial<React.ComponentProps<typeof AboutBuildModal>> = {}) {
        const allProps = {
            onExited: jest.fn(),
            config,
            socketStatus: {connected: true, serverHostname: 'mock.localhost'},
            ...props,
        };

        const state = {
            entities: {
                general: {
                    config: allProps.config,
                    license: {},
                },
                users: {
                    currentUserId: 'currentUserId',
                },
            },
        };

        return renderWithContext(<AboutBuildModal {...allProps}/>, state);
    }

    test('should show the build details without edition or licence information', () => {
        renderAboutBuildModal();

        expect(screen.getByTestId('aboutModalVersion')).toHaveTextContent('Mattermost Version: 3.6.0');
        expect(screen.getByTestId('aboutModalDBVersionString')).toHaveTextContent('Database Schema Version: 77');
        expect(screen.getByTestId('aboutModalBuildNumber')).toHaveTextContent('Build Number: 123456');
        expect(screen.getByText('Hostname: mock.localhost', {exact: false})).toBeInTheDocument();
        expect(screen.getByText('Build Hash: abcdef1234567890', {exact: false})).toBeInTheDocument();

        expect(screen.queryByText(/Edition/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Licensed to/)).not.toBeInTheDocument();
        expect(screen.queryByText(/EE Build Hash/)).not.toBeInTheDocument();

        expect(screen.getByRole('link', {name: 'server'})).toHaveAttribute('href', 'https://github.com/mattermost/mattermost-server/blob/master/NOTICE.txt');
    });

    test('should link to the source code', () => {
        renderAboutBuildModal();

        expect(screen.getByTestId('aboutModalSourceCode')).toHaveTextContent(`Source code: ${SOURCE_CODE_URL}`);
        expect(screen.getByRole('link', {name: SOURCE_CODE_URL})).toHaveAttribute('href', SOURCE_CODE_URL);
    });

    test('should show n/a if this is a dev build', () => {
        renderAboutBuildModal({config: {...config, BuildNumber: 'dev'}, socketStatus: {connected: false, serverHostname: ''}});

        expect(screen.getByTestId('aboutModalVersion')).toHaveTextContent('Mattermost Version: dev');
        expect(screen.getByTestId('aboutModalBuildNumber')).toHaveTextContent('Build Number: n/a');
        expect(screen.getByText('Hostname: disconnected', {exact: false})).toBeInTheDocument();
    });

    test('should call onExited callback when the modal is hidden', async () => {
        const onExited = jest.fn();
        renderAboutBuildModal({onExited});

        await userEvent.click(screen.getByText('Close'));
        expect(onExited).toHaveBeenCalledTimes(1);
    });
});
