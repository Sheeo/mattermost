// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Package telemetry used to send usage data to Mattermost Inc. That sender has
// been removed; what remains is the server's telemetry ID, which also serves as
// the push-notification server ID, the plugin diagnostic ID and the support
// packet ID, and no-op SendTelemetry* methods kept for their call sites.
package telemetry

import (
	"context"
	"fmt"
	"time"

	"github.com/mattermost/mattermost/server/public/model"
	"github.com/mattermost/mattermost/server/public/plugin"
	"github.com/mattermost/mattermost/server/public/shared/httpservice"
	"github.com/mattermost/mattermost/server/public/shared/mlog"
	"github.com/mattermost/mattermost/server/v8/channels/store"
	"github.com/mattermost/mattermost/server/v8/platform/services/searchengine"
)

const (
	DBAccessAttempts    = 3
	DBAccessTimeoutSecs = 10
)

type TrackFeature string

const (
	TrackGuestFeature          TrackFeature = "guest_accounts"
	TrackGroupsFeature         TrackFeature = "custom_groups"
	TrackReadOnlyFeature       TrackFeature = "read_only_channels"
	TrackSharedChannelsFeature TrackFeature = "shared_channels"
	TrackScheduledPosts        TrackFeature = "scheduled_posts"
)

const (
	TrackPropertyUser       = "user_actual_id"
	TrackPropertyGroup      = "group_id"
	TrackPropertyChannel    = "channel_id"
	TrackPropertyPostAuthor = "post_owner_id"
	TrackPropertyUserAgent  = "user_agent"
)

type ServerIface interface {
	Config() *model.Config
	IsLeader() bool
	HTTPService() httpservice.HTTPService
	GetPluginsEnvironment() *plugin.Environment
	License() *model.License
	GetRoleByName(context.Context, string) (*model.Role, *model.AppError)
	GetSchemes(string, int, int) ([]*model.Scheme, *model.AppError)
}

type TelemetryService struct {
	srv         ServerIface
	dbStore     store.Store
	log         *mlog.Logger
	TelemetryID string
}

func New(srv ServerIface, dbStore store.Store, _ *searchengine.Broker, log *mlog.Logger, _ bool) (*TelemetryService, error) {
	service := &TelemetryService{
		srv:     srv,
		dbStore: dbStore,
		log:     log,
	}

	if err := service.ensureTelemetryID(); err != nil {
		return nil, fmt.Errorf("unable to ensure telemetry ID: %w", err)
	}

	return service, nil
}

func (ts *TelemetryService) ensureTelemetryID() error {
	if ts.TelemetryID != "" {
		return nil
	}

	id := model.NewId()
	var err error

	for range DBAccessAttempts {
		ts.log.Info("Ensuring the telemetry ID..")
		systemID := &model.System{Name: model.SystemTelemetryId, Value: id}
		systemID, err = ts.dbStore.System().InsertIfExists(systemID)
		if err != nil {
			ts.log.Info("Unable to get/set the telemetry ID", mlog.Err(err))
			time.Sleep(DBAccessTimeoutSecs * time.Second)
			continue
		}

		ts.TelemetryID = systemID.Value
		ts.log.Info("telemetry ID is set", mlog.String("id", ts.TelemetryID))
		return nil
	}

	return fmt.Errorf("unable to get the telemetry ID: %w", err)
}

// SendTelemetry is a no-op: telemetry is never sent.
func (ts *TelemetryService) SendTelemetry(event string, properties map[string]any) {}

// SendTelemetryForFeature is a no-op: telemetry is never sent.
func (ts *TelemetryService) SendTelemetryForFeature(featureName TrackFeature, event string, properties map[string]any) {
}

// Shutdown is kept for the server's shutdown sequence; there is nothing to close.
func (ts *TelemetryService) Shutdown() error {
	return nil
}
