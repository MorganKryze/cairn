package render

import (
	"strings"
	"testing"

	"github.com/MorganKryze/cairn/src/internal/config"
	"github.com/MorganKryze/cairn/src/internal/testutil"
)

func TestAboutHashInPage(t *testing.T) {
	dir := testutil.WriteFiles(t, map[string]string{
		"site.yaml":     "locales: [en]\nabout: Hello there\n",
		"services.yaml": "- {id: a, url: https://a.example.org, name: A}\n",
	})
	cfg, err := config.Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	m, err := BuildModel(cfg, nil)
	if err != nil {
		t.Fatal(err)
	}
	home := string(m.Pages["en"].HTML)
	h1 := aboutHash(cfg.Site.About)
	if !strings.Contains(home, `data-about="`+h1+`"`) {
		t.Errorf("home missing data-about=%q", h1)
	}
	if h2 := aboutHash(config.LString{"": "Hello there, edited"}); h2 == h1 {
		t.Error("hash should change when the note changes")
	}
	if aboutHash(nil) != "" {
		t.Error("empty note should have no hash")
	}
}

func TestStarterModelAndInit(t *testing.T) {
	m := StarterModel()
	home := string(m.Pages["en"].HTML)
	for _, want := range []string{"services.yaml", "getting-started", "<code>cairn -init</code>"} {
		if !strings.Contains(home, want) {
			t.Errorf("starter page missing %q", want)
		}
	}
	// What -init prints must itself boot: load it the way a real directory is.
	dir := testutil.WriteFiles(t, map[string]string{"services.yaml": config.StarterServices})
	if _, err := config.Load(dir); err != nil {
		t.Errorf("what cairn -init prints does not load: %v", err)
	}
}

// theme.hosting_word: always is one attribute on <html>, which the stylesheet
// reads to keep the flag's word open; without it the page is what it was.
func TestHostingWordAlwaysMarksThePage(t *testing.T) {
	for _, c := range []struct {
		site string
		want bool
	}{
		{"locales: [en]\n", false},
		{"locales: [en]\ntheme: {hosting_word: hover}\n", false},
		{"locales: [en]\ntheme: {hosting_word: always}\n", true},
	} {
		dir := testutil.WriteFiles(t, map[string]string{
			"site.yaml":     c.site,
			"services.yaml": "- {id: a, url: https://a.example.org, name: A}\n",
		})
		cfg, err := config.Load(dir)
		if err != nil {
			t.Fatal(err)
		}
		m, err := BuildModel(cfg, nil)
		if err != nil {
			t.Fatal(err)
		}
		if got := strings.Contains(string(m.Pages["en"].HTML), `data-hosting-word="always"`); got != c.want {
			t.Errorf("%q: marked %v, want %v", c.site, got, c.want)
		}
	}
}

// An operator state draws the badge cairn's own do, with the operator's word
// and note, falling back to the default locale's like any text, and leaves the
// card live: its link and its Open button stay.
func TestAnOperatorStateDrawsItsBadge(t *testing.T) {
	dir := testutil.WriteFiles(t, map[string]string{
		"site.yaml":     "locales: [en, fr]\nstates: {lan: {label: {en: LAN only}, note: {en: Home network only., fr: Réseau de la maison.}}}\n",
		"services.yaml": "- {id: a, url: https://a.example.org, name: A, state: lan}\n",
	})
	cfg, err := config.Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	m, err := BuildModel(cfg, nil)
	if err != nil {
		t.Fatal(err)
	}
	en, fr := string(m.Pages["en"].HTML), string(m.Pages["fr"].HTML)
	for _, want := range []string{`class="card-badge card-badge-lan"`, ">LAN only<", "Home network only.", `href="https://a.example.org"`} {
		if !strings.Contains(en, want) {
			t.Errorf("en lacks %s", want)
		}
	}
	if strings.Contains(en, "card-off") {
		t.Error("the card is muted, as if the state disabled it")
	}
	// No French label: the English one, marked as English.
	if !strings.Contains(fr, `<span lang="en">LAN only</span>`) || !strings.Contains(fr, "Réseau de la maison.") {
		t.Error("fr does not fall back to the English label, marked, beside its own note")
	}
}
