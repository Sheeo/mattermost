// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {shallow} from 'enzyme';
import React from 'react';

import BotDefaultIcon from 'images/bot_default_icon.png';
import {fireEvent, renderWithContext, screen} from 'tests/react_testing_utils';

import Avatar from './avatar';

jest.mock('images/bot_default_icon.png', () => '/static/files/bot_default_icon.png');

describe('components/widgets/users/Avatar', () => {
    test('should match the snapshot', () => {
        const wrapper = shallow(
            <Avatar
                url='test-url'
                username='test-username'
                size='xl'
            />,
        );
        expect(wrapper).toMatchSnapshot();
    });

    test('should match the snapshot only with url', () => {
        const wrapper = shallow(
            <Avatar url='test-url'/>,
        );
        expect(wrapper).toMatchSnapshot();
    });

    test('should match the snapshot only plain text', () => {
        const wrapper = shallow(
            <Avatar text='SA'/>,
        );
        expect(wrapper).toMatchSnapshot();
    });

    test('should fall back once and stop when the fallback image also fails to load', () => {
        const srcSetter = jest.spyOn(HTMLImageElement.prototype, 'src', 'set');

        renderWithContext(
            <Avatar url='/static/plugins/some-bot/icon.png'/>,
        );

        const img = screen.getByRole('img');

        fireEvent.error(img);
        expect(img.getAttribute('src')).toBe(BotDefaultIcon);
        expect(srcSetter).toHaveBeenCalledTimes(1);

        // The fallback fails too, as it does when a stale tab references an asset from an earlier build
        fireEvent.error(img);
        fireEvent.error(img);
        expect(img.getAttribute('src')).toBe(BotDefaultIcon);
        expect(srcSetter).toHaveBeenCalledTimes(1);

        srcSetter.mockRestore();
    });
});
