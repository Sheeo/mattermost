// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package api4

import (
	"encoding/json"
	"net/http"

	"github.com/mattermost/mattermost/server/public/model"
	"github.com/mattermost/mattermost/server/public/shared/mlog"
)

// This server never loads a licence. The endpoints clients poll keep
// answering with the unlicensed state; the ones that would add, remove or
// request a licence answer 501 Not Implemented.
func (api *API) InitLicense() {
	api.BaseRoutes.APIRoot.Handle("/trial-license", api.APISessionRequired(licenseNotSupported)).Methods(http.MethodPost)
	api.BaseRoutes.APIRoot.Handle("/trial-license/prev", api.APISessionRequired(licenseNotSupported)).Methods(http.MethodGet)
	api.BaseRoutes.APIRoot.Handle("/license", api.APISessionRequired(licenseNotSupported)).Methods(http.MethodPost)
	api.BaseRoutes.APIRoot.Handle("/license", api.APISessionRequired(licenseNotSupported)).Methods(http.MethodDelete)
	api.BaseRoutes.APIRoot.Handle("/license/client", api.APIHandler(getClientLicense)).Methods(http.MethodGet)
	api.BaseRoutes.APIRoot.Handle("/license/load_metric", api.APISessionRequired(getLicenseLoadMetric)).Methods(http.MethodGet)
}

func licenseNotSupported(c *Context, w http.ResponseWriter, r *http.Request) {
	c.Err = model.NewAppError("licenseNotSupported", "api.license.not_supported.app_error", nil, "", http.StatusNotImplemented)
}

func getClientLicense(c *Context, w http.ResponseWriter, r *http.Request) {
	format := r.URL.Query().Get("format")

	if format == "" {
		c.Err = model.NewAppError("getClientLicense", "api.license.client.old_format.app_error", nil, "", http.StatusBadRequest)
		return
	}

	if format != "old" {
		c.SetInvalidParam("format")
		return
	}

	var clientLicense map[string]string

	if c.App.SessionHasPermissionTo(*c.AppContext.Session(), model.PermissionReadLicenseInformation) {
		clientLicense = c.App.Srv().ClientLicense()
	} else {
		clientLicense = c.App.Srv().GetSanitizedClientLicense()
	}

	if _, err := w.Write([]byte(model.MapToJSON(clientLicense))); err != nil {
		c.Logger.Warn("Error while writing response", mlog.Err(err))
	}
}

// getLicenseLoadMetric always reports zero load: there is no licensed user count.
func getLicenseLoadMetric(c *Context, w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(map[string]int{"load": 0}); err != nil {
		c.Logger.Warn("Error while writing response", mlog.Err(err))
	}
}
