// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React, {useEffect, useState} from 'react';

import type {FileInfo} from '@mattermost/types/files';

import {getFilePreviewUrl, getFileDownloadUrl, getFileUrl} from 'mattermost-redux/utils/file_utils';

import Constants, {FileTypes} from 'utils/constants';
import {getFileType} from 'utils/utils';

import './image_preview.scss';

interface Props {
    fileInfo: FileInfo;
    canDownloadFiles: boolean;
}

export default function ImagePreview({fileInfo, canDownloadFiles}: Props) {
    const isExternalFile = !fileInfo.id;

    let fileUrl;
    let previewUrl;
    if (isExternalFile) {
        fileUrl = fileInfo.link;
        previewUrl = fileInfo.link;
    } else {
        fileUrl = getFileDownloadUrl(fileInfo.id);
        previewUrl = fileInfo.has_preview_image ? getFilePreviewUrl(fileInfo.id) : fileUrl;
    }

    // Previews are scaled down to 1920px wide, so load the original in the
    // background and swap to it once it has loaded. Not needed when the user
    // cannot download the original, the image is external, it has no preview
    // (already showing the original), or it is a GIF (the preview is a still).
    let originalUrl = '';
    if (
        !isExternalFile &&
        canDownloadFiles &&
        fileInfo.has_preview_image &&
        fileInfo.extension?.toLowerCase() !== Constants.IMAGE_TYPE_GIF
    ) {
        originalUrl = getFileUrl(fileInfo.id);
        if (originalUrl === previewUrl) {
            originalUrl = '';
        }
    }

    const [loadedOriginalUrl, setLoadedOriginalUrl] = useState('');

    useEffect(() => {
        if (!originalUrl) {
            return undefined;
        }

        let cancelled = false;
        const image = new Image();
        image.onload = () => {
            if (!cancelled) {
                setLoadedOriginalUrl(originalUrl);
            }
        };
        image.src = originalUrl;

        return () => {
            cancelled = true;
        };
    }, [originalUrl]);

    const displayedUrl = loadedOriginalUrl && loadedOriginalUrl === originalUrl ? originalUrl : previewUrl;

    if (!canDownloadFiles) {
        return <img src={displayedUrl}/>;
    }

    let conditionalSVGStyleAttribute;
    if (getFileType(fileInfo.extension) === FileTypes.SVG) {
        conditionalSVGStyleAttribute = {
            width: fileInfo.width,
            height: 'auto',
        };
    }

    return (
        <a
            className='image_preview'
            href='#'
        >
            <img
                className='image_preview__image'
                loading='lazy'
                data-testid='imagePreview'
                alt={'preview url image'}
                src={displayedUrl}
                style={conditionalSVGStyleAttribute}
            />
        </a>
    );
}
