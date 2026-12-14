// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

package api4

import (
	"context"
	"net/http"
	"testing"

	"github.com/stretchr/testify/require"

	"github.com/mattermost/mattermost/server/public/model"
)

func TestGetOldClientLicense(t *testing.T) {
	mainHelper.Parallel(t)
	th := Setup(t)
	defer th.TearDown()
	client := th.Client

	license, _, err := client.GetOldClientLicense(context.Background(), "")
	require.NoError(t, err)

	require.NotEqual(t, license["IsLicensed"], "", "license not returned correctly")

	_, err = client.Logout(context.Background())
	require.NoError(t, err)

	_, _, err = client.GetOldClientLicense(context.Background(), "")
	require.NoError(t, err)

	resp, err := client.DoAPIGet(context.Background(), "/license/client", "")
	require.Error(t, err, "get /license/client did not return an error")
	require.Equal(t, http.StatusBadRequest, resp.StatusCode,
		"expected 400 bad request")

	resp, err = client.DoAPIGet(context.Background(), "/license/client?format=junk", "")
	require.Error(t, err, "get /license/client?format=junk did not return an error")
	require.Equal(t, http.StatusBadRequest, resp.StatusCode,
		"expected 400 Bad Request")

	license, _, err = th.SystemAdminClient.GetOldClientLicense(context.Background(), "")
	require.NoError(t, err)

	require.Equal(t, "false", license["IsLicensed"], "server must report itself as unlicensed")
}

func TestLicenseManagementNotSupported(t *testing.T) {
	mainHelper.Parallel(t)
	th := Setup(t)
	defer th.TearDown()

	resp, err := th.SystemAdminClient.UploadLicenseFile(context.Background(), []byte("junk"))
	require.Error(t, err)
	CheckNotImplementedStatus(t, resp)

	resp, err = th.SystemAdminClient.RemoveLicenseFile(context.Background())
	require.Error(t, err)
	CheckNotImplementedStatus(t, resp)

	resp, err = th.SystemAdminClient.RequestTrialLicense(context.Background(), 1000)
	require.Error(t, err)
	CheckNotImplementedStatus(t, resp)

	httpResp, err := th.SystemAdminClient.DoAPIGet(context.Background(), "/trial-license/prev", "")
	require.Error(t, err)
	require.Equal(t, http.StatusNotImplemented, httpResp.StatusCode)

	require.Nil(t, th.App.Srv().License())
}

func TestGetLicenseLoadMetric(t *testing.T) {
	mainHelper.Parallel(t)
	th := Setup(t)
	defer th.TearDown()

	_, resp, err := th.CreateClient().GetLicenseLoadMetric(context.Background())
	require.Error(t, err)
	CheckUnauthorizedStatus(t, resp)

	th.App.Srv().SetLicense(model.NewTestLicense())
	data, _, err := th.Client.GetLicenseLoadMetric(context.Background())
	require.NoError(t, err)
	require.Equal(t, 0, data["load"])
}
