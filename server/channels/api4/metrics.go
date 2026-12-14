// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package api4

import (
	"encoding/json"
	"net/http"

	"github.com/mattermost/mattermost/server/public/model"
	"github.com/mattermost/mattermost/server/public/shared/mlog"
)

func (api *API) InitClientPerformanceMetrics() {
	api.BaseRoutes.APIRoot.Handle("/client_perf", api.APISessionRequiredTrustRequester(submitPerformanceReport)).Methods(http.MethodPost)
}

func submitPerformanceReport(c *Context, w http.ResponseWriter, r *http.Request) {
	if !*c.App.Config().MetricsSettings.EnableClientMetrics {
		return
	}

	// Without metrics infra available, write valid reports to the performance log
	// level instead. As before, the client gets no error code in this case.
	if c.App.Metrics() == nil {
		var report model.PerformanceReport
		if json.NewDecoder(r.Body).Decode(&report) == nil && report.IsValid() == nil {
			logPerformanceReport(c, &report)
		}
		return
	}

	var report model.PerformanceReport
	if jsonErr := json.NewDecoder(r.Body).Decode(&report); jsonErr != nil {
		c.SetInvalidParamWithErr("submitPerformanceReport", jsonErr)
		return
	}

	if err := report.IsValid(); err != nil {
		c.SetInvalidParamWithErr("submitPerformanceReport", err)
		return
	}

	if appErr := c.App.RegisterPerformanceReport(c.AppContext, &report); appErr != nil {
		c.Err = appErr
		return
	}

	ReturnStatusOK(w)
}

func logPerformanceReport(c *Context, report *model.PerformanceReport) {
	fields := []mlog.Field{
		mlog.String("user_id", c.AppContext.Session().UserId),
		mlog.String("client_id", report.ClientID),
		mlog.Map("client_labels", report.Labels),
	}
	for kind, samples := range map[string][]*model.MetricSample{"counter": report.Counters, "histogram": report.Histograms} {
		for _, s := range samples {
			mlog.Log(mlog.LvlPerformance, "Client performance", append(fields,
				mlog.String("kind", kind),
				mlog.String("metric", string(s.Metric)),
				mlog.Float("value", s.Value),
				mlog.Float("measured_at", s.Timestamp),
				mlog.Map("labels", s.Labels),
			)...)
		}
	}
}
