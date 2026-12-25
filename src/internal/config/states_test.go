package config

import (
	"strings"
	"testing"

	"github.com/MorganKryze/cairn/src/internal/testutil"
)

// A state site.yaml declares is one a service may name, and only then; cairn's
// five cannot be redeclared, and a declared one needs its word and its note.
func TestOperatorStates(t *testing.T) {
	const svc = "- {id: a, url: https://a.example.org, name: A, state: lan}\n"
	for _, c := range []struct {
		name, site, services, refusal string
	}{
		{"declared", "states: {lan: {label: LAN only, note: Home network only.}}\n", svc, ""},
		{"translated", "locales: [en, fr]\nstates: {lan: {label: {en: LAN only, fr: Réseau local}, note: {en: Home., fr: Maison.}}}\n", svc, ""},
		{"undeclared", "", svc, `service "a": unknown state "lan"`},
		{"built in", "states: {beta: {label: Beta, note: Testing.}}\n", "- {id: a, url: https://a.example.org, name: A}\n", "one of cairn's own"},
		{"no label", "states: {lan: {note: Home.}}\n", svc, "states.lan has no label"},
		{"no note", "states: {lan: {label: LAN only}}\n", svc, "states.lan has no note"},
		{"bad id", "states: {Lan: {label: L, note: N}}\n", "- {id: a, url: https://a.example.org, name: A}\n", "is not an id"},
	} {
		t.Run(c.name, func(t *testing.T) {
			dir := testutil.WriteFiles(t, map[string]string{"site.yaml": c.site, "services.yaml": c.services})
			_, err := Load(dir)
			switch {
			case c.refusal == "" && err != nil:
				t.Errorf("refused: %v", err)
			case c.refusal != "" && (err == nil || !strings.Contains(err.Error(), c.refusal)):
				t.Errorf("got %v, want a refusal saying %q", err, c.refusal)
			}
		})
	}
}

// An operator state only labels: it never takes a url away the way soon and
// retired do.
func TestAnOperatorStateDisablesNothing(t *testing.T) {
	dir := testutil.WriteFiles(t, map[string]string{
		"site.yaml":     "states: {lan: {label: LAN only, note: Home.}}\n",
		"services.yaml": "- {id: a, name: A, state: lan}\n",
	})
	if _, err := Load(dir); err == nil || !strings.Contains(err.Error(), "missing or invalid url") {
		t.Errorf("a lan service without a url was accepted: %v", err)
	}
}
