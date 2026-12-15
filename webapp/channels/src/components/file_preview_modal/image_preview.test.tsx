// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {act, render} from '@testing-library/react';
import {shallow} from 'enzyme';
import React from 'react';

import ImagePreview from 'components/file_preview_modal/image_preview';

import {TestHelper} from 'utils/test_helper';

describe('components/view_image/ImagePreview', () => {
    const fileInfo1 = TestHelper.getFileInfoMock({id: 'file_id', extension: 'm4a', has_preview_image: false});
    const baseProps = {
        canDownloadFiles: true,
        fileInfo: fileInfo1,
    };

    test('should match snapshot, without preview', () => {
        const wrapper = shallow(
            <ImagePreview {...baseProps}/>,
        );

        expect(wrapper).toMatchSnapshot();
    });

    test('should match snapshot, with preview', () => {
        const props = {
            ...baseProps,
            fileInfo: {
                ...fileInfo1,
                id: 'file_id_1',
                has_preview_image: true,
            },
        };

        const wrapper = shallow(
            <ImagePreview {...props}/>,
        );

        expect(wrapper).toMatchSnapshot();
    });

    test('should match snapshot, without preview, cannot download', () => {
        const props = {
            ...baseProps,
            canDownloadFiles: false,
        };

        const wrapper = shallow(
            <ImagePreview {...props}/>,
        );

        expect(wrapper).toMatchSnapshot();
    });

    test('should match snapshot, with preview, cannot download', () => {
        const props = {
            ...baseProps,
            canDownloadFiles: false,
            fileInfo: {
                ...fileInfo1,
                id: 'file_id_1',
                has_preview_image: true,
            },
        };

        const wrapper = shallow(
            <ImagePreview {...props}/>,
        );

        expect(wrapper).toMatchSnapshot();
    });

    test('should not download link for external file', () => {
        fileInfo1.link = 'https://example.com/image.png';
        const props = {
            ...baseProps,
            fileInfo: {
                ...fileInfo1,
                link: 'https://example.com/image.png',
                id: '',
            },
        };

        const wrapper = shallow(
            <ImagePreview {...props}/>,
        );

        expect(wrapper.find('a').prop('href')).toBe('#');
        expect(wrapper.find('img').prop('src')).toBe(props.fileInfo.link);
    });
});

describe('components/view_image/ImagePreview original image loading', () => {
    class MockImage {
        static instances: MockImage[] = [];
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        src = '';

        constructor() {
            MockImage.instances.push(this);
        }
    }

    const originalGlobalImage = global.Image;

    beforeEach(() => {
        MockImage.instances = [];
        (global as any).Image = MockImage;
    });

    afterEach(() => {
        (global as any).Image = originalGlobalImage;
    });

    const previewFileInfo = TestHelper.getFileInfoMock({
        id: 'file_id_1',
        extension: 'png',
        has_preview_image: true,
    });

    const previewProps = {
        canDownloadFiles: true,
        fileInfo: previewFileInfo,
    };

    test('shows the preview, requests the original and swaps to it once loaded', () => {
        const {container} = render(<ImagePreview {...previewProps}/>);
        const img = container.querySelector('img') as HTMLImageElement;

        expect(img.getAttribute('src')).toBe('/api/v4/files/file_id_1/preview');
        expect(MockImage.instances).toHaveLength(1);
        expect(MockImage.instances[0].src).toBe('/api/v4/files/file_id_1');

        act(() => {
            MockImage.instances[0].onload?.();
        });

        expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v4/files/file_id_1');
    });

    test('keeps showing the preview if the original fails to load', () => {
        const {container} = render(<ImagePreview {...previewProps}/>);
        const img = container.querySelector('img') as HTMLImageElement;

        act(() => {
            MockImage.instances[0].onerror?.();
        });

        expect(img.getAttribute('src')).toBe('/api/v4/files/file_id_1/preview');
    });

    test('does not request the original when files cannot be downloaded', () => {
        const {container} = render(
            <ImagePreview
                {...previewProps}
                canDownloadFiles={false}
            />,
        );

        expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v4/files/file_id_1/preview');
        expect(MockImage.instances).toHaveLength(0);
    });

    test('does not request the original for external files', () => {
        const {container} = render(
            <ImagePreview
                {...previewProps}
                fileInfo={{
                    ...previewFileInfo,
                    id: '',
                    link: 'https://example.com/image.png',
                }}
            />,
        );

        expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.com/image.png');
        expect(MockImage.instances).toHaveLength(0);
    });

    test('does not request the original when there is no preview', () => {
        const {container} = render(
            <ImagePreview
                {...previewProps}
                fileInfo={{
                    ...previewFileInfo,
                    has_preview_image: false,
                }}
            />,
        );

        expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v4/files/file_id_1?download=1');
        expect(MockImage.instances).toHaveLength(0);
    });

    test('does not request the original for GIFs', () => {
        const {container} = render(
            <ImagePreview
                {...previewProps}
                fileInfo={{
                    ...previewFileInfo,
                    extension: 'gif',
                }}
            />,
        );

        expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v4/files/file_id_1/preview');
        expect(MockImage.instances).toHaveLength(0);
    });

    test('does not refetch the original on rerender', () => {
        const {container, rerender} = render(<ImagePreview {...previewProps}/>);

        expect(MockImage.instances).toHaveLength(1);

        rerender(<ImagePreview {...previewProps}/>);
        rerender(<ImagePreview {...previewProps}/>);

        expect(MockImage.instances).toHaveLength(1);

        act(() => {
            MockImage.instances[0].onload?.();
        });

        rerender(<ImagePreview {...previewProps}/>);

        expect(MockImage.instances).toHaveLength(1);
        expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/v4/files/file_id_1');
    });
});
