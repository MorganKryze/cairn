package status

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"testing"
)

// testdata/live is read twice: here by the Go providers, and in a browser by
// status-live.js against an exported site (scripts/export.mjs). Both have to
// reach expected.json, or a static site and a server would disagree about the
// same monitor.
func TestTheLiveFixtureReachesItsExpectedVerdicts(t *testing.T) {
	var want map[string]map[string]string
	b, err := os.ReadFile("testdata/live/expected.json")
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(b, &want); err != nil {
		t.Fatal(err)
	}
	files := map[string]string{
		"/api/v1/endpoints/statuses":      "gatus.json",
		"/api/status-page/live":           "kuma-page.json",
		"/api/status-page/heartbeat/live": "kuma-heartbeat.json",
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.ServeFile(w, r, "testdata/live/"+files[r.URL.Path])
	}))
	defer srv.Close()
	for _, provider := range []string{"gatus", "kuma"} {
		got, err := Fetch(Source{Provider: provider, URL: srv.URL, Slug: "live"})
		if err != nil {
			t.Fatalf("%s: %v", provider, err)
		}
		levels := map[string]string{}
		for id, st := range got {
			levels[id] = st.Level
		}
		if !reflect.DeepEqual(levels, want[provider]) {
			t.Errorf("%s: got %v, want %v", provider, levels, want[provider])
		}
	}
}
