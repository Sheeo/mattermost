// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package email

import (
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/mattermost/mattermost/server/public/model"
)

func TestProcessMessageAttachments(t *testing.T) {
	mainHelper.Parallel(t)
	th := Setup(t).InitBasic()
	defer th.TearDown()

	post := &model.Post{
		Message: "This is the message",
	}

	messageAttachments := []*model.SlackAttachment{
		{
			Color:      "#FF0000",
			Pretext:    "message attachment 1 pretext",
			AuthorName: "author name",
			AuthorLink: "https://example.com/slack_attachment_1/author_link",
			AuthorIcon: "https://example.com/slack_attachment_1/author_icon",
			Title:      "message attachment 1 title",
			TitleLink:  "https://example.com/slack_attachment_1/title_link",
			Text:       "message attachment 1 text",
			ImageURL:   "https://example.com/slack_attachment_1/image",
			ThumbURL:   "https://example.com/slack_attachment_1/thumb",
			Fields: []*model.SlackAttachmentField{
				{
					Short: true,
					Title: "message attachment 1 field 1 title",
					Value: "message attachment 1 field 1 value",
				},
				{
					Short: false,
					Title: "message attachment 1 field 2 title",
					Value: "message attachment 1 field 2 value",
				},
				{
					Short: true,
					Title: "message attachment 1 field 3 title",
					Value: "message attachment 1 field 3 value",
				},
				{
					Short: true,
					Title: "message attachment 1 field 4 title",
					Value: "message attachment 1 field 4 value",
				},
			},
		},
		{
			Color:      "#FF0000",
			Pretext:    "message attachment 2 pretext",
			AuthorName: "author name 2",
			Text:       "message attachment 2 text",
		},
	}

	model.ParseSlackAttachment(post, messageAttachments)

	processedAttachmentsPost := ProcessMessageAttachments(post, "https://example.com")
	require.NotNil(t, processedAttachmentsPost)
	require.Len(t, processedAttachmentsPost, 2)
	require.Equal(t, processedAttachmentsPost[0].Color, "#FF0000")
	require.Equal(t, processedAttachmentsPost[0].FieldRows[0].Cells[0].Title, "message attachment 1 field 1 title")
	require.Equal(t, processedAttachmentsPost[1].Color, "#FF0000")
}

func TestGetMessageForNotificationSticker(t *testing.T) {
	es := &Service{}
	var gotID string
	var gotArgs map[string]any
	translate := func(id string, args ...any) string {
		gotID = id
		if len(args) > 0 {
			gotArgs, _ = args[0].(map[string]any)
		}
		if id == "api.post.get_message_for_notification.sticker_sent_unnamed" {
			return "Sent a sticker."
		}
		return "Sent a sticker: " + gotArgs["Name"].(string)
	}

	post := &model.Post{
		Type:    "custom_sticker",
		Message: "![wave <b>](/plugins/com.github.mattermost-plugin-stickers/api/v1/stickers/abc/image =200x200)",
	}
	post.AddProp("sticker_name", " wave <b> ")

	got := es.GetMessageForNotification(post, "team", "https://example.com", translate)
	require.Equal(t, "api.post.get_message_for_notification.sticker_sent", gotID)
	require.Equal(t, "wave <b>", gotArgs["Name"])
	require.Equal(t, "Sent a sticker: wave &lt;b&gt;", got)

	t.Run("missing name", func(t *testing.T) {
		p := &model.Post{Type: "custom_sticker"}
		got := es.GetMessageForNotification(p, "team", "https://example.com", translate)
		require.Equal(t, "api.post.get_message_for_notification.sticker_sent_unnamed", gotID)
		require.Equal(t, "Sent a sticker.", got)
	})
}
