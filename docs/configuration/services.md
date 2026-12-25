# Services

Services are the cards on the page. cairn reads them from every `*.yaml` file
in `/config` except `site.yaml` and `categories.yaml`, so you can keep one
file or [one file per category](../recipes/multiple-files.md).

Any text field accepts a plain string or a per-locale map; see
[Languages](i18n.md).

## Keys

| Key          | Required | Default          | What it is                                                                                                                                                   |
| ------------ | -------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`         | yes      | n/a              | Unique slug; becomes the detail page URL. Lowercase letters, digits, dashes.                                                                                 |
| `url`        | yes\*    | n/a              | Where the card links. `https://…` or an absolute path. Optional with `state: soon` or `state: retired`, which link nowhere.                                  |
| `name`       | yes      | n/a              | The card title.                                                                                                                                              |
| `desc`       | no       | empty            | One line under the name. Keep it plain: what the tool does for the visitor.                                                                                  |
| `details`    | no       | empty            | Longer text for the [detail page](#detail-pages); paragraphs and [CommonMark, minus raw HTML](text.md).                                                      |
| `images`     | no       | `[]`             | Screenshots for the detail page; see [Preview images](#preview-images).                                                                                      |
| `category`   | no       | `other`          | Group id; see `categories.yaml` in the [reference](../reference.md#categoriesyaml).                                                                          |
| `icon`       | no       | neutral glyph    | Slug, URL or `/assets` path, or `{light, dark}` for a [monochrome mark](theming.md#artwork-that-cannot-serve-both-themes); see [Icons](../recipes/icons.md). |
| `tags`       | no       | `[]`             | Extra search words, invisible on the page. Add synonyms in every language.                                                                                   |
| `selfhosted` | no       | none             | `true` if you run it yourself, `false` if hosted elsewhere; shows a flag on the card. See [Hosting flag](#hosting-flag).                                     |
| `state`      | no       | none             | `soon`, `retired`, `beta`, `deprecated`, `new`, or one you declare in site.yaml; a badge on the card. See [Where a service stands](#where-a-service-stands). |
| `state_note` | no       | the state's note | One line saying what the state means for this service, localized; replaces the built-in note. Needs `state`.                                                 |
| `sign_in`    | no       | `false`          | `true` if a visitor will need an account; a lock after the name, a note on the detail page. See [Behind a sign-in](#behind-a-sign-in).                       |
| `on_demand`  | no       | `false`          | `true` if a proxy starts the service on the first request; a neutral mark instead of a status pill. See [Started on demand](#started-on-demand).             |

## Full example

```yaml
- id: photos
  url: https://photos.example.org
  category: photos
  icon: immich
  name: { fr: Photothèque, en: Photo library }
  desc: { fr: Sauvegarder et retrouver vos photos., en: Back up and browse your photos. }
  details:
    fr: |
      Vos photos de téléphone, sauvegardées automatiquement et retrouvables
      par date, par lieu ou par visage.
    en: |
      Your phone photos, backed up automatically and searchable by date,
      place or face.
  tags: [images, backup, sauvegarde]
```

## Detail pages

Every service gets a page at `/{locale}/{id}/` with its name, description,
`details` text and an "Open" button. The card shows a discreet
detail-page glyph only when `details` or `images` is set; the card itself
always goes straight to the tool.

Write `details` for the visitor who wonders _"when would I use this?"_:
start from a situation, not from features.

## Hosting flag

Set `selfhosted: true` on a service you run yourself, or `selfhosted: false`
on one hosted by someone else. The card gains a small flag at the start of its
foot, the row under the icon and the text, that shows an icon and its word
("Self-hosted" / "External"). On a screen with a mouse the word appears when
the card is hovered or focused; `theme.hosting_word: always` in site.yaml
keeps it shown there too. A touch screen always shows it. Omit the key and
the card carries no flag.

It is a data-location cue for your guests: which tools keep their data on your
server, and which send them to a third party.

The flag is also what [`service_links.confirm: external`](site.md#leaving-the-site)
reads, if you want the ones you do not run to say so before a visitor follows
them. A service with no flag at all never counts as external there.

### Making the flag lead somewhere

By default the flag is text: a click on it opens the service, like the rest of
the card. Give it a target in `site.yaml` and it becomes a link of its own,
which is the place to explain what "self-hosted" means to a visitor who has
never met the word.

```yaml
# site.yaml
hosting_flag:
  self: hosting # a page cairn serves, by its id
  external: https://example.org/why # or any URL
```

Each key is optional and they are independent: set one and only that flag
becomes a link.

**The value is a page id, not a path.** cairn builds the link in the language
the visitor is reading, so a French visitor lands on the French page, the same
way the footer already links these pages. Writing `/en/hosting/` yourself would
pin one language for everybody. A path (`/why`) or a URL passes through as
written, and a URL opens in a new tab.

A name that matches no page stops the load and lists the pages that do exist.
`cairn -check` also says so when a target is set and no service carries that
flag, since the flag it points from is then never drawn.

One thing worth knowing before you set it: the card is one big link to the
service, and a linked flag is a second target inside it, next to the pill. The
flag shows its word, so it is a wide one, and a thumb that lands within 8px
above or below it follows the flag rather than the card. That is the trade, and
it is why the flag stays plain text unless you ask.

The labels are translated in every built-in language and, like all UI text,
can be reworded per locale from `site.yaml`:

```yaml
strings:
  host.self: { fr: Chez moi, en: On my server }
  host.external: { fr: Cloud tiers, en: Third-party }
```

## Where a service stands

`state` puts a word on the card, above the name:

```yaml
- id: forge
  name: Forge
  state: soon
```

**The state is what you declare, the status is what the monitor measures.** They
sit on the same card and answer different questions: the pill in the corner
says whether the service answered a moment ago, the badge on the top edge says
whether it is worth going at all.

Five words, in two groups.

`beta`, `deprecated` and `new` change nothing but the badge. The link works, the
service is monitored as before, and its pill keeps reporting.

`soon` and `retired` take the destination away. The card stops being a link and
leaves the tab order, its status pill is gone since there is nothing to
monitor, and `-emit-gatus` writes no endpoint for it. The card is muted so it
reads as gone at a glance.

`url` becomes optional for those two: a service that does not exist yet has no
address, and one you retire keeps the address it had, in your file, no longer
linked. **Retiring a service is adding a line, never deleting one.**

A [detail page](#detail-pages) still works for both, and it is worth writing:
it is the one place left to say where people should go instead. It loses its
Open button and nothing else.

One honest word about `new`: it is the only state that goes stale on its own,
because nobody comes back to remove it. cairn will not chase it for you and
there is no date field to make it expire. That is deliberate: a directory that
needs a calendar is a different program.

The five words come from the strings table, so they read in the page's
language. See [Languages](i18n.md).

Each state also carries a short note that says what the word means: "Available,
but still being tested: it may change." for `beta`. The detail page prints it on
a line under the state, and on the card the badge is a button: one tap or click
on it shows the note above the badge. When the generic line does not fit your
service, write your own with `state_note`:

```yaml
- id: forge
  name: Forge
  url: https://forge.example.org
  state: beta
  state_note:
    en: Open for testing until March. Your repositories may be reset.
    fr: Ouvert aux tests jusqu’en mars. Vos dépôts peuvent être réinitialisés.
```

A plain string works too, and a locale you leave out falls back to the default
language like every other text. `state_note` without `state` stops the start,
since there is no badge for it to explain:

```text
config: services.yaml line 1: service "forge" has a state_note but no state (expected: state: soon / retired / beta / deprecated / new, beside the note)
```

### A state of your own

When none of the five says it, declare one under `states:` in site.yaml, with
the word its badge shows and the note that badge opens. Both translate like
every other text:

```yaml
# site.yaml
states:
  lan:
    label: { en: LAN only, fr: Réseau local }
    note:
      en: Reachable from the home network, not from outside.
      fr: Joignable depuis le réseau de la maison, pas de l'extérieur.
```

```yaml
# services.yaml
- id: nas
  url: https://nas.home.arpa
  name: NAS
  state: lan
```

A state of your own only adds the badge, in a neutral colour: the card keeps
its link, its pill and its Open button, and the service still needs a `url`.
`state_note` replaces its note for one service, as for the others. An id is
lowercase letters, digits and dashes, and cannot be one of the five: to reword
those, use `strings:` with `state.beta` and `state.beta.note`. A service that
names a state nobody declared stops the start:

```text
config: service "nas": unknown state "lan" (expected one of: soon, retired, beta, deprecated, new, or one declared under states: in site.yaml)
```

## Behind a sign-in

```yaml
sign_in: true
```

Tells the visitor they will need an account before they get anything out of
this service. The card puts a lock right after the name, and the detail page
opens with a short note saying so and suggesting whom to ask.

It says nothing about how you protect the service: a login page, SSO or basic
auth all read the same to someone arriving from here. To point people at your
own sign-up or to your identity provider, override the note once for the whole
site through `strings`:

```yaml
strings:
  signin.note:
    en: Sign in with your Libre account. No account yet? Write to me.
    fr: Connectez-vous avec votre compte Libre. Pas encore de compte ? Écrivez-moi.
```

Anything specific to one service belongs in its `details`.

## Started on demand

```yaml
- id: wiki
  name: Wiki
  url: https://wiki.example.org
  on_demand: true
```

For a service that sleeps until someone opens it, behind a proxy such as
Sablier that starts the container on the first request. A monitor cannot tell
a sleeping service from a broken one, so it would paint it Offline most of the
day.

With `on_demand: true`, the card shows a neutral "On demand" mark where the
status pill would sit, and the detail page adds a note: the service starts when
opened, and the first load may take a few seconds. Whatever the monitor says,
the service never gets a pill, and `-emit-gatus` writes no endpoint for it.

`state: soon` and `state: retired` win: the card loses its link and its pill
already, so the mark goes too, and `cairn -check` says so:

```text
warning: service "wiki": on_demand does nothing beside state: retired, which already takes away the link and the status pill (drop on_demand, or the state once the service is back)
```

## Preview images

A screenshot answers _"what does it look like?"_ better than any paragraph.
Put the files in a `media/` folder next to your yaml and reference them by
name; each entry is a plain path or a `{src, caption}` pair:

```yaml
- id: photos
  # …
  images:
    - screen.png
    - src: albums.png
      caption: { fr: La vue albums., en: The albums view. }
```

They appear on the detail page, in order, after the text. Each one has a
"See the full screenshot" link under it, and under its caption if it has one,
which opens the image file itself in the same tab. cairn serves `media/` itself
at `/media/`, so previews stay self-hosted like everything else; a full URL or
an `/assets/…` path passes through unchanged.

On a phone, a screenshot wider than the column keeps a readable height of
17rem and scrolls sideways, with a fade on the side it continues; one that fits
the column at that height simply fills it. This needs the image's width and
height, which cairn reads from the files in `media/` only: a full URL or an
`/assets/…` image shrinks to the column width instead. In the dark theme
screenshots are dimmed a little, and come back to full brightness when the
pointer is on them or the keyboard is in them.

`screen.png` and `/media/screen.png` are two spellings of the same file, and
cairn opens the file behind either one before it serves the page. A name that
reaches nothing is a config error giving the path it looked for, so a typo
stops at startup rather than showing a visitor an empty frame.

Next: [Site](site.md)
