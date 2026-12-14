// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package api4

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/require"

	"github.com/mattermost/mattermost/server/public/model"
)

// TestOpenSourceFeaturesWithoutLicense checks that features upstream hides
// behind a licence work on this unlicensed server.
func TestOpenSourceFeaturesWithoutLicense(t *testing.T) {
	mainHelper.Parallel(t)
	th := Setup(t).InitBasic()
	defer th.TearDown()

	th.App.Srv().SetLicense(nil)
	ctx := context.Background()

	t.Run("custom group", func(t *testing.T) {
		id := model.NewId()
		group, resp, err := th.SystemAdminClient.CreateGroup(ctx, &model.Group{
			DisplayName:    "dn_" + id,
			Name:           model.NewPointer("name" + id),
			Source:         model.GroupSourceCustom,
			AllowReference: true,
		})
		require.NoError(t, err)
		CheckCreatedStatus(t, resp)

		_, _, err = th.SystemAdminClient.UpsertGroupMembers(ctx, group.Id, &model.GroupModifyMembers{UserIds: []string{th.BasicUser2.Id}})
		require.NoError(t, err)

		th.AddPermissionToRole(model.PermissionUseGroupMentions.Id, model.ChannelUserRoleId)
		_, _, err = th.Client.CreatePost(ctx, &model.Post{ChannelId: th.BasicChannel.Id, Message: "hello @" + *group.Name})
		require.NoError(t, err)
		require.Eventually(t, func() bool {
			member, appErr := th.App.GetChannelMember(th.Context, th.BasicChannel.Id, th.BasicUser2.Id)
			return appErr == nil && member.MentionCount > 0
		}, 5*time.Second, 100*time.Millisecond, "group mention should notify group members")
	})

	t.Run("channel bookmark", func(t *testing.T) {
		_, resp, err := th.Client.CreateChannelBookmark(ctx, &model.ChannelBookmark{
			ChannelId:   th.BasicChannel.Id,
			DisplayName: "link",
			LinkUrl:     "https://example.com",
			Type:        model.ChannelBookmarkLink,
		})
		require.NoError(t, err)
		CheckCreatedStatus(t, resp)
	})

	t.Run("scheduled post", func(t *testing.T) {
		_, resp, err := th.Client.CreateScheduledPost(ctx, &model.ScheduledPost{
			Draft: model.Draft{
				CreateAt:  model.GetMillis(),
				UserId:    th.BasicUser.Id,
				ChannelId: th.BasicChannel.Id,
				Message:   "scheduled",
			},
			ScheduledAt: model.GetMillis() + 100000,
		})
		require.NoError(t, err)
		CheckCreatedStatus(t, resp)
	})

	t.Run("post acknowledgement", func(t *testing.T) {
		post, _, err := th.Client.CreatePost(ctx, &model.Post{
			ChannelId: th.BasicChannel.Id,
			Message:   "please acknowledge",
			Metadata: &model.PostMetadata{Priority: &model.PostPriority{
				Priority:     model.NewPointer(model.PostPriorityUrgent),
				RequestedAck: model.NewPointer(true),
			}},
		})
		require.NoError(t, err)

		_, _, err = th.Client.AcknowledgePost(ctx, post.Id, th.BasicUser.Id)
		require.NoError(t, err)
	})

	t.Run("team scheme and channel moderation", func(t *testing.T) {
		require.NoError(t, th.App.SetPhase2PermissionsMigrationStatus(true))

		_, resp, err := th.SystemAdminClient.CreateScheme(ctx, &model.Scheme{
			DisplayName: model.NewId(),
			Name:        model.NewId(),
			Scope:       model.SchemeScopeTeam,
		})
		require.NoError(t, err)
		CheckCreatedStatus(t, resp)

		_, _, err = th.SystemAdminClient.GetChannelModerations(ctx, th.BasicChannel.Id, "")
		require.NoError(t, err)
	})
}
