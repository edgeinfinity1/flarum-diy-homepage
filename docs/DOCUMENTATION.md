# DIY Homepage documentation

[English overview](../README.md) · [简体中文简介](../README.zh-CN.md)

This reference covers configuration, widget behavior, permissions, integrations and development for DIY Homepage on Flarum 2. Start with the README for the feature overview and a short setup guide. Version 0.1.0 is the first stable release, available on [Packagist](https://packagist.org/packages/edgeinfinity/diy-homepage). The package targets Flarum `^2.0.2` and PHP `^8.3`.

## Contents

- [Screenshots](#screenshots)
- [Requirements and installation](#requirements-and-installation)
- [Routes and layout](#routes-and-layout)
- [Built-in widgets](#built-in-widgets)
- [Backgrounds, text and decoration](#backgrounds-text-and-decoration)
- [Statistics and online privacy](#statistics-and-online-privacy)
- [Configuration format](#configuration-format)
- [Registering another widget type](#registering-another-widget-type)
- [FoF Widgets Core bridge](#fof-widgets-core-bridge)
- [Development](#development)
- [Publishing releases and Packagist automation](#publishing-releases-and-packagist-automation)
- [License](#license)

## Screenshots

The READMEs include [English](../README.md#screenshots) and [Simplified Chinese](../README.zh-CN.md#实机截图) galleries covering the desktop homepage in light/dark themes, the mobile layout, the admin layout editor and separate light/dark background controls. See [screenshot notes](screenshots/README.md) for the capture environment and demonstration content.

## Requirements and installation

- PHP 8.3 or later in the PHP 8 series; Flarum `^2.0.2`.
- Optional: `fof/forum-widgets-core`. The bridge was exercised with Widgets Core 2.0.2.
- Compiled `js/dist` assets are included. Node.js is needed only for development.

Install the stable package from Packagist in your Flarum directory:

```sh
composer require edgeinfinity/diy-homepage:"^0.1.9"
php flarum cache:clear
```

The `^0.1.9` constraint accepts compatible 0.1.x updates. To update within that range, back up your forum and exported layout, then run `composer update edgeinfinity/diy-homepage --with-dependencies` and clear Flarum's cache. If you previously added the temporary GitHub VCS repository for evaluation, remove it with `composer config --unset repositories.diy-homepage` before switching to the stable constraint. Node.js is not required for installation.

Enable **DIY Homepage** in the administration panel, then open its extension settings. A generic five-widget layout is supplied. Changes to the visual editor take effect after **Save Changes**; reload open forum pages to load the new configuration.

## Routes and layout

`/home` always opens the homepage. Its navigation item appears before All Discussions. The navigation label, page-hero heading/subtitle and sticky sidebar are configurable. The **Show the top Flarum banner** switch is enabled by default and controls only the DIY homepage banner, without affecting All Discussions or other pages. The hero uses Flarum's `Hero` component and `WelcomeHero` styling. A blank heading falls back to the navigation label; a custom heading does not change the navigation or browser tab title. Its optional heading icon accepts Font Awesome classes (default `fas fa-house`) or an image URL, with a separate visibility switch. Its plain-text subtitle supports line breaks and can be left empty; it is independent of the global welcome message and its dismiss preference.

The **Forum root homepage** mode (setting suffix home_mode) accepts enabled, disabled and guests. Enabled makes / the DIY homepage for everyone. Guests does so only for signed-out visitors. Disabled uses the configured forum default. If the global default is /home but the mode excludes the actor, / falls back to All Discussions. The navigation link and canonical URL use the actor’s home address. A legacy `/home` link redirects to `/` only for an actor whose default page is DIY Homepage. Query parameters and installation subdirectories are preserved.

When home_mode has not been saved, the existing global /home default continues to mean everyone; otherwise the legacy guest_home flag is honored. New installations retain the guest-only default. HTTP middleware, API defaultRoute and canonical URLs share the same policy. No personal user preference or database migration is added.

The `fullWidth` region sits below the hero and spans the left navigation, main and right columns. The existing `top` region, labeled **Upper**, spans the main and right columns. Existing saved `top` widgets keep their placement. On smaller screens the regions stack in `fullWidth`, `top`, `main`, `sidebar` order. Desktop widget widths follow Flarum's sidebar variables. The sticky right column reserves its scrollbar outside the widgets, shows it on hover or keyboard focus, and does not narrow the content when it appears. When FoF Widgets Core places a native homepage widget in All Discussions, the bridge also reserves the scrollbar outside that sidebar's fixed card width. Themes may supply `--diy-home-scrollbar-thumb` and `--diy-home-scrollbar-track` for browsers using standard scrollbar colors, or style the WebKit scrollbar pseudo-elements. The extension uses theme colors and supports light and dark themes.

The page exposes `HomePage.providesIndexSidebar = true` for extensions that opt their existing sidebar controls into additional pages. Daily check-in controls remain the responsibility of their provider; the homepage does not implement rewards or duplicate its actions. FoF news can be placed in `fullWidth` by adding a FoF widget instance, subject to the provider's availability settings.

The **Page appearance** group controls the radius of native surfaces, authored controls and imported FoF standard content containers. Leave the radius blank to use Flarum's `--border-radius`, as used by the Start Discussion button; `0` gives square corners. Avatars, native circular discussion controls and decorative orbit shapes keep their own geometry. **Emphasized headings** is off by default and uses the standard widget heading style; enabling it applies larger headings and colored icons to native headings and standard FoF imported headings, independently of **Enable override**. With override off, only typography and colors change: provider content, DOM, display mode and subtitle placement are preserved. Standard style retains the provider’s original appearance. Each widget's **Heading style** can inherit this default or explicitly select **Standard** or **Emphasized**, allowing different styles in the main column and sidebar.

## Built-in widgets

All instances support a region, audience (`all`, `guests`, `members`) and enabled state. In addition to the four displayed regions, **Configuration only** (`configOnly`) stores fully editable instances that never render or preload data on the homepage. Use **Add to configuration only**, or duplicate an existing widget and change its region. Enabled native instances in this area remain available to FoF; disabled instances are unavailable there too. All native widgets, including banners, have a title, subtitle, optional heading link and an optional Font Awesome or image icon. `showTitle: false` removes their heading bar. A banner's heading bar is independent of its body text blocks, background and decoration. FoF headings remain with the provider unless **Enable override** is selected under **Heading and navigation link**; then these same content and layout controls apply to that homepage instance. Heading style remains available in both modes for standard FoF headings. Provider content and permissions remain unchanged.

| Type | Settings and behavior |
| --- | --- |
| `banner` | Ordered text blocks, buttons, theme/solid/gradient backgrounds, optional images and an optional decoration. Legacy title/text/image settings remain readable. |
| `image` | Image URL, alternative text, optional destination and caption. Uses an existing image URL; does not upload files. |
| `notice` | Ordered plain-text blocks, `soft`/`plain`/`accent` tone and action buttons. |
| `html` | Trusted HTML fragment in `settings.html`, edited as source. Standard heading, background, audience, spacing and FoF export controls apply. |
| `discussions` | Core `DiscussionListItem`, including its avatar, controls and extension hooks, with search/IDs, sort, limit, an independent excerpt switch and optional featured first discussion. Visible selected IDs lead in the supplied order; search results fill remaining slots without duplicates. |
| `users` | Core Avatar, Tooltip, username helper and profile Link, with search/IDs, sort, limit and optional biography. Selected IDs retain the supplied order. |
| `stats` | Individually enabled and ordered totals, online members, recent activity, post-type and tag counts. Counts follow the current actor's visibility. |
| `links` | A collection of links and actions. |
| `search` | Discussion search form and configurable placeholder. |
| `divider` | A horizontal line or blank space, with an optional normal heading. |
| `fof` | An installed FoF widget selected by its registered ID. |

Discussion filters use the forum's normal search syntax. Additional search operators come from the forum's installed extensions. User search uses the standard users endpoint and requires its normal permissions; selected user IDs use the single-user endpoint. Permission failures produce a local empty/error state instead of exposing protected records.

Links/actions support `url`, `all`, `compose`, `signup` and `login`, with a label, optional Font Awesome/image icon and audience. The selected action determines the behavior: only `url` uses the stored URL, so switching an existing link to a command takes effect even if its previous URL is retained. URLs to another origin open a new tab with `noopener noreferrer`; the same behavior applies to heading links, linked images and external excerpt links. Internal action links keep Flarum navigation. Sign-up and login actions disappear for members. Compose uses Flarum's standard composer/login flow. Secondary actions, heading and read-more links use the sidebar's text color and hover color/background without an underline; heading/read-more arrows have a 1px left margin. Mobile homepage discussion lists retain the page's horizontal gutters.

Native data widgets (`discussions`, `users`, `stats`) default to `settings.loadMode: "preload"`. A direct homepage visit includes their data in the page payload, including configured search results. These requests run as the current actor and preserve visibility, selected-ID ordering and excerpt includes. Flarum 2 search gambits are translated to structured API filters before preloading; the configured loading preference is never overridden merely because a query is present. `"async"` loads after the page instead, useful for expensive queries. Navigation from another page uses asynchronous loading in either mode. Preload failures leave the rest of the page available and allow the widget to retry asynchronously.

The server parser follows the current locale's core author, created, hidden, unread, email and group gambits, plus enabled official tags, lock, sticky, subscriptions and suspend gambits. Actor permissions gate the same operators as in the browser. Repeated tags retain their AND/OR arrays and negation; unknown syntax remains in the full-text query for the search driver. Third-party JavaScript-only gambits can add matching server conversion by listening to `EdgeInfinity\DiyHomepage\Event\Searching` through Flarum's `Extend\Event`. The event exposes the resource `type`, current `actor`, and mutable `filters` (including the remaining `q`). Extensions should preserve access checks and the `q` key. A custom gambit without server support may need explicit async mode; the plugin does not silently change the selected mode.

Loading states render the widget's background immediately. Discussions and users reserve rows according to their configured limit; statistics render their configured labels before counts arrive. An optional instance-level `loadingHeight` (0–3000px, blank or 0 for automatic) overrides the minimum reserved content height while loading. Imported FoF providers retain their own loading behavior and permissions. Their standard loading indicators reserve 120px initially, then reuse the measured height for the same widget, actor and viewport. Measurements are held in session storage for up to 30 minutes and never contain record data. Provider preloading remains controlled by FoF Widgets Core and the provider.

Choose **Number animation** in each statistics widget’s **Loading and placeholders** tab. The selected style is stored in `settings.animateNumbers`.

| Value | First display | Later updates |
| --- | --- | --- |
| `none` | Show the formatted value immediately | Show the new value immediately |
| `traditional` (default) | Count up from zero over 1.2 seconds with cubic ease-out, as in Flarum’s CommunityPulse | Show the new value immediately |
| `mechanical` | Roll the digits up from zero | Roll changed digits forward or backward by decimal place |

Omitted values and the legacy boolean `true` select Traditional. Existing layouts with `false` select No animation. Both animated modes respect the browser’s reduced-motion preference, reserve space for the final value and expose the final count to assistive technology.

Discussion **Show post excerpts** (`settings.showExcerpt`) defaults to true, independently of **Feature the first discussion** (`settings.featured`). Disabling it removes both ordinary and featured summaries, including when another route has already loaded posts into the frontend store. Ordinary summaries reuse FoF Synopsis when enabled, including its first/last-post selection, tag overrides and member display preferences. Homepage queries explicitly load the selected source post, so a direct visit and a return from All Discussions show the same summaries. Without FoF Synopsis, a plain first-post excerpt is used. Ordinary rows keep the core list padding without an extra homepage separator or row padding.

Open native dropdowns lift their widget above subsequent surfaces. In the sticky sidebar, menus use fixed viewport positioning to escape the scroll clip, then close if scrolling moves their anchor or the viewport is resized. This keeps the core controls, focus handling and keyboard dismissal.

Ordinary editor text fields render plain text; Custom HTML is the explicit exception described below. Featured excerpts retain text, line breaks, paragraph boundaries, preformatted line breaks and HTTP(S) hyperlinks from the rendered first post, up to 360 text characters; media, embeds, scripts and hidden spoilers are omitted. The excerpt sits outside the discussion row's link so its links work independently. URLs configured in the editor accept forum paths beginning with `/`, or absolute HTTP(S) URLs. A local path is relative to the forum installation, including installations in a subdirectory. Script, data and protocol-relative configuration URLs are rejected in dedicated URL fields; HTML source is not processed by this URL helper.

### Custom HTML

Add **Custom HTML**, open **Content**, and paste an HTML fragment into **HTML source**. The type is `html` and the source is the string `settings.html`; missing or empty source produces empty content. Normal title, icon, subtitle, heading link, background, audience, enabled state, spacing, duplication, ordering and JSON import/export all work. Configuration-only instances are available through the optional FoF bridge. No additional data request, database table or migration is needed.

```html
<div class="community-card">
  <h3>Welcome to our community</h3>
  <p>Read the latest <a href="/all">discussions</a>.</p>
  <ul><li>Share an idea</li><li>Meet other members</li></ul>
</div>
```

The source is saved verbatim, including whitespace, Unicode and HTML entities. Both server validation and JSON import accept up to 50,000 Unicode characters per HTML widget; the entire JSON configuration remains limited to 128 KiB on save. Titles and other ordinary text fields retain their existing escaped rendering and variable support. HTML source does not interpolate variables, Markdown, BBCode or PHP: `{username}` stays literal and actor data never becomes markup.

This is **trusted administrator HTML**, rendered via Mithril `m.trust`, without sanitization or sandboxing. Flarum's normal administration permission is required to save settings. Event attributes, embedded content and CSS can affect the page or execute code; never use untrusted input or store secrets. Audience filtering is not a general secret-storage facility. The editor deliberately displays source only, so opening or editing a fragment does not execute it in the administrator page. Script tags are not a supported script-loading mechanism and are not recreated or evaluated by this widget; implement JavaScript integrations as an extension with an appropriate lifecycle.

Use a fragment, not an entire document with `html`, `head` or `body`. Scope any CSS to `[data-home-widget="your-widget-id"] .DiyHome-html` to avoid affecting other widgets; styles are not automatically scoped. Images, videos and iframes receive a maximum-width default, and wide content scrolls within the widget. Explicit inline styles may override these defaults. The usual light/dark background controls remain available. HTML links use native browser navigation rather than Flarum's Link component: include your installation subdirectory in root-relative links and add `rel="noopener noreferrer"` when using `target="_blank"`. Third-party embeds remain subject to the browser's and provider's policies.

## Backgrounds, text and decoration

Widget options use tabs for placement, heading, content, loading, actions, background and decoration; only applicable tabs are shown. Enabled, move up/down, duplicate and remove controls remain visible in each collapsed widget header. Tabs remember their selection per widget while this settings page is open, without adding fields to saved configuration. Use Left/Right, Home and End to switch tabs with the keyboard; narrow screens can scroll the tab strip. Each text block has its own collapsible editor, including typography controls when its style is Custom. Native widgets support `background.mode` of `theme`, `solid` or `gradient`. Theme mode keeps the original theme-derived appearance. Solid mode uses `leftColor` and an optional `leftImage`; gradient mode adds `rightColor` and `rightImage`. Colors accept hexadecimal notation and use theme colors when blank. `angle` (0–360 degrees), `position` (midpoint, 0–100%) and `width` (transition width, 0–100%) control the color and image blend. `imageX`, `imageY`, `imageFit` (`cover`/`contain`/`manual`) and `imageOpacity` control the images. In manual mode, `imageScale` (1–500, default 100) sets the minimum image width as a percentage of the background container width. Images retain their aspect ratio and always fill the background height; narrow or tall widgets crop the excess width instead of shrinking the image and leaving vertical gaps. Horizontal and vertical position select the visible area. Each theme has its own scale. Image values are existing URLs, with no upload or server-side fetch feature.

Text blocks offer small label, large title, body, caption and custom styles. Every text block has an independent `marginBottom` (0–120px); blank retains the existing 14px spacing, and the setting is independent of theme colors. Selecting **Custom** exposes a per-block `fontSize` (12–120px; blank uses 24px), `fontFamily` (a CSS font family list of up to 300 characters; blank inherits the site font), and `fontColor` palette with separate `light` and `dark` hexadecimal colors. The corresponding high-contrast theme uses the same color; a blank color inherits the default text color. This lets a banner's large title use a smaller size, a different font or theme-specific colors without affecting other text blocks. Font names must already be available on the site or in the browser; these settings do not download fonts. Existing banner `settings.titleFontSize` and `titleFontFamily` values remain a compatibility fallback for preset large-title blocks. The page-level WelcomeHero uses Flarum's core title styling and has no font settings.

Each text block also accepts `safeWidth` (1–100%, blank keeps the original layout). It limits that block to a proportion of the available width inside the widget padding, including on mobile, so text can stay on a readable side of a gradient or image. The safe area follows the block's left, center or right alignment. Banner `settings.actionsSafeWidth` provides the same independent control for the button group, following `actionsAlign`; long buttons wrap inside it. These widths are shared by all theme modes. Unconfigured banners retain their original decoration allowance on desktop and full content width on mobile.

Custom backgrounds have two editor columns. Store these color, image and geometry fields under `background.light` and `background.dark`; the shared `background.mode` selects the background type. The corresponding palette also applies to `light-hc` or `dark-hc`, and switches immediately with Flarum's theme. Missing per-theme fields inherit the original flat fields, so older configurations keep their appearance until edited. An explicit blank color uses the active theme color; a blank image removes that image. For example:

```json
{
  "mode": "gradient",
  "light": { "leftColor": "#f3dce7", "rightColor": "#e9f4ff", "angle": 115 },
  "dark": { "leftColor": "#182a37", "rightColor": "#352038", "angle": 250 }
}
```

Theme authors can target `.DiyHome-backgroundLayer--light` / `--dark` inside `.DiyHome-background`, and `.DiyHome-heroTitle` / `.DiyHome-heroIcon` for the page heading. Existing widget instance selectors (`data-home-widget`) remain available.

Banner and notice `settings.texts` are ordered blocks with `text`, `kind` (`eyebrow`, `title`, `body`, `caption`, `custom`), `position` (`beforeActions`, `afterActions`), `align` (`left`, `center`, `right`) and optional `showIcon`, `icon`, `iconImage`. Add, delete and reorder them independently. An explicit empty array removes all body text blocks, while the separate heading bar still follows `showTitle`. Without the array, legacy text/title settings remain readable; an explicitly empty legacy eyebrow stays hidden. Banner `settings.actionsAlign` controls the button group. A banner's legacy title becomes a text block when its texts are first edited.

Banner `settings.decoration` accepts `enabled`, `orbits`, `icon`, `imageUrl`, `size` (24–400px), `opacity` (0–1) and `x`/`y` (0–100% center coordinates). Disable the decoration to free the full content width. Empty icon and image values can leave only the optional outlines. Image icons take precedence over Font Awesome names throughout the native widgets.

Banners size their height from the text and actions plus padding, with no fixed minimum height. Background images and optional decorations do not force extra height; longer content expands the banner normally.

## Statistics and online privacy

Discussion collections and statistics each accept `settings.realtime` (boolean, default `true`). Their **Content** tab exposes the switch. With Flarum Realtime discussion list updates enabled, discussion collections check their visible selections and search results, including sort and display limit. Each collection’s button refreshes its list. A positive Realtime release interval also refreshes the list after the countdown. Zero selects manual refresh for discussions. Both widget types check for missed changes after reconnecting.

Statistics read their configured metrics as soon as discussion or post activity arrives, including when discussion lists use manual refresh. Activity received during a request is combined into one follow-up read.

An enabled online metric also tracks arrivals on FoF Online Users Widget’s `presence-online` channel when Flarum Realtime and FoF are active and FoF allows the viewer to join. The FoF widget can be placed anywhere or omitted from the layout. Arrivals are grouped over 2–5 seconds before reading the saved online metrics from the stats endpoint. Each count respects its own activity window and the viewer’s permissions. Disconnecting leaves the member counted until their activity ages out.

While the homepage tab is visible, online counts are also checked every minute, including for guests, count-only viewers and sites without the optional extensions. A hidden tab catches up on return if a read is due. The widget’s **Real-time updates** switch controls both paths. The Realtime discussion-list setting controls discussion and post activity separately.

Each stats instance has `settings.stats`, an ordered list of `{id, metric, enabled, label?, icon?, ...filters}`. Without this list, the three original totals remain enabled. Each item can be switched off, reordered, added or removed:

| Metric | Filter and meaning |
| --- | --- |
| `users`, `discussions` | Visible member/discussion totals. |
| `posts` | Visible `comment` posts, excluding event posts. |
| `online` | Members seen within `minutes` (1–60, default 5). Guest sessions are not counted. |
| `recentPosts` | Visible comments created in the last `days` (1–365, default 7). |
| `recentUsers` | Visible members who joined in the last `days`. |
| `recentDiscussions` | Visible discussions created in the last `days`. |
| `postType` | Visible posts of `postType` (default `comment`), using Flarum's registered post types. |
| `tagDiscussions` | Visible discussions in a tag selected by its `tag` slug; requires Flarum Tags. |

The online metric requires **View online member count (without identities)** (`edgeinfinity-diy-homepage.viewOnlineCount`) or FoF Online Users Widget's existing `viewOnlineUsersWidget` permission. The new permission grants only the count. Members who hide their online status are excluded unless the viewer has `user.viewLastSeenAt`. Unauthorized or unavailable metrics are omitted. Other metrics retain the models' visibility scopes; totals may differ from providers that include hidden discussions or event posts.

In Administration → Permissions, this count permission supports **Everyone**, **Members**, or specific groups. Select **Everyone** to show the count to guests as well. This does not grant access to the online member list or change members' privacy preferences.

`GET /api/diy-homepage/stats?widget=<instance-id>` selects only a saved, enabled stats instance visible to the current audience. It returns `{items: [{id, label, icon, count}]}`. Unknown or unavailable widget IDs return 404. Filters come from the saved configuration. The endpoint also requires normal forum-view permission.

## Configuration format

The editor can add, duplicate, remove and reorder widgets, move them between regions and edit their type-specific settings. The advanced JSON area supports copying/exporting the current configuration and importing a complete replacement: apply the JSON, then save.

```json
{
  "version": 1,
  "appearance": { "radius": "", "emphasizedTitles": false },
  "widgets": [
    {
      "id": "recent",
      "type": "discussions",
      "region": "main",
      "enabled": true,
      "audience": "all",
      "title": "Latest conversations",
      "subtitle": "Join a discussion",
      "icon": "far fa-comments",
      "titleStyle": "emphasized",
      "linkLabel": "View all",
      "linkUrl": "/all",
      "settings": {
        "query": "",
        "sort": "-lastPostedAt",
        "limit": 5,
        "featured": true,
        "showExcerpt": true
      }
    }
  ]
}
```

The JSON string is stored in `edgeinfinity-diy-homepage.config`. Other setting suffixes are `home_mode` (with legacy `guest_home` fallback), `sticky_sidebar`, `nav_label`, `hero_enabled`, `hero_title`, `hero_subtitle`, `hero_show_icon`, `hero_icon` and `hero_icon_image`. The Flarum page banner is enabled by default; switch off **Show the top Flarum banner** to remove it from the DIY homepage only. All Discussions and other pages keep their own banners. Navigation and browser-tab titles remain independent. Configuration limits are 128 KiB, 50 widget instances, 20 records/selected IDs per data widget, 20 text blocks and 12 actions/links or statistics per widget. Radius accepts 0–64px or a blank theme default. `titleStyle` accepts `inherit` (also the default when absent), `fof` or `emphasized`; `showExcerpt` must be a boolean when supplied. Instance IDs must be unique and contain at most 64 letters, numbers, underscores or hyphens. Statistics IDs must also be unique within their instance. Keep instance IDs stable: FoF references include them. The schema stays at version 1 and accepts the earlier layout format.

Settings saves are restricted by Flarum's normal administration permissions and validated on the server. Disabled widgets and widgets/actions for another audience are removed from the forum payload. Audience controls presentation; providers must still authorize their own data endpoints.

## Registering another widget type

Other extensions can register types on `app.diyHomepage` in **both** the forum and admin frontends. Declare this package as a Composer dependency so that its frontend registry loads first. Register before this extension's initializer at priority `-20`; priority `-10` is suitable. Use a namespaced type to avoid collisions.

Shared registration function:

```js
export function registerMessage(app, MessageWidget) {
  app.diyHomepage.register('acme:message', {
    label: () => 'Message',
    title: () => 'Community message',
    icon: 'far fa-comment',
    defaults: { message: '' },
    fields: [
      { key: 'message', type: 'textarea', label: () => 'Message' }
    ],
    component: MessageWidget
  });
}
```

Forum entrypoint:

```js
import app from 'flarum/forum/app';
import Component from 'flarum/common/Component';
import { registerMessage } from '../common/registerMessage';

class MessageWidget extends Component {
  view() {
    return m('p', this.attrs.settings.message || '');
  }
}

app.initializers.add('acme/home-message', () => {
  registerMessage(app, MessageWidget);
}, -10);
```

The admin entrypoint imports `flarum/admin/app` and calls the same registration function with `null` as the component. Only the forum needs the rendering component. Translate labels in a real extension.

Registry methods are `register(type, definition)`, `get(type)` and `all()` (an array of `[type, definition]` pairs). Duplicate registrations throw. A definition accepts:

- `label()` and optional `title()` for the editor and default heading; `icon` for Font Awesome.
- JSON-safe `defaults` and a `fields` array for the admin editor.
- `component`, a Mithril component receiving `{ widget, settings }`.
- Optional `isAvailable(widget)` to suppress an unavailable instance on the forum.

Fields use `{ key, type, label, options?, help?, default?, min?, max?, step? }`. Supported types: `text`, `textarea`, `code` (a multiline, left-to-right, monospace source editor without live preview), `url`, `number` (defaults to 1–20, with optional range and step), `boolean`, `select`, `links`, `fof`, `themeColors`, plus the built-in `texts` and `stats` editors. A `themeColors` field edits `{light, dark}` hexadecimal colors, with blank values retaining the provider default; JSON import validates this shape for registered fields. A select's `options` maps values to strings or label functions. Field labels and help may be strings or functions. A boolean field's `default` determines its editor state when the setting is absent; it does not write a value until edited. A links field edits the action/link schema described above. Definitions can set `loading: true` to expose the instance's loading-height editor; the provider must consume `--diy-home-loading-height` while loading. Custom JSON-safe settings are preserved; built-in property names retain their validation rules. Providers should validate their additional options on the server and handle loading, empty and error states in their components. Unregistered types remain in saved configuration and are hidden on the forum until their provider is available.


## Text variables, actions and spacing

Display text supports {username}, {displayName}, {forumTitle} and {forumDescription}. Username and display name use the translated Guest label when signed out. Unknown variables are preserved, and double braces ({{username}}) display a literal token. Replacements happen once at render time using the current actor, through normal escaped text nodes; HTML is never interpreted.


A per-use default can be written as `{username, "Guest"}` or `{forumDescription, "Welcome to our community"}`. Defaults apply to known variables whose raw value is missing, null or an empty string. A signed-out user has no username/display name, so the explicit default takes precedence over the translated Guest label; without a default, the existing Guest/display-name-to-username fallback remains. Non-empty values (including whitespace, zero or false) are kept. `{username, ""}` allows an empty result.

The default must be a JSON double-quoted string, with optional spaces/tabs around the name and comma. JSON escapes such as `\"`, `\\`, `\n` and `\uXXXX` are supported; commas and braces inside the quoted string are ordinary text. Single quotes, bare values, expressions and nested variables are not supported. Unknown variables and malformed tokens remain visible unchanged. `{{username, "Guest"}}` displays `{username, "Guest"}` literally. Defaults and resolved values are never interpolated again or interpreted as HTML.

Supported fields: native widget title, subtitle and heading-link label (also FoF imports with heading override enabled); banner/notice text blocks (including legacy text); action labels; image alt text and caption; search placeholder; statistics custom labels; page-banner title and subtitle. URLs, API queries, CSS, custom HTML source, navigation labels and imported provider content are outside interpolation.

Each action/link accepts style: auto, primary or secondary. Missing/auto preserves existing classes, including the first banner button being primary. Explicit styles follow the item when reordered. All widgets with editable actions use the same behavior.

A divider uses settings.dividerStyle (line or blank) and settings.height (0–300px, default 24). Its normal heading, subtitle, icon and heading link remain available. Disable its heading for an anonymous separator. Divider background and loading controls are omitted because they do not apply.

Statistics settings accept independent statsNumberFontSize / statsLabelFontSize (8–120px or blank), statsNumberFontFamily / statsLabelFontFamily (existing CSS font stacks, maximum 300 characters), and statsNumberFontWeight / statsLabelFontWeight (normal, bold, or 100–900 in steps of 100, plus 650). Blank preserves 17px/650 numbers and 12px/normal labels; fonts are not downloaded. Placeholders use the same typography as loaded data.

Instance flags noBottomPadding and noBottomMargin are boolean and default to false. The former removes bottom content-surface padding, including standard imported FoF content wrappers, while retaining list-row spacing. The latter removes the space after that widget in its region. Cross-region layout gaps stay unchanged. Provider-specific wrappers remain the provider's responsibility.

The editor hides controls that cannot affect the current widget: imported title/icon/subtitle/link controls appear only when heading override is enabled; heading style is always available, and banner legacy image controls apply only to theme backgrounds. Image positioning/fitting controls appear only when a corresponding background image exists. Saved legacy values are preserved for round-tripping and changing modes later. Optional Friends of Flarum Widgets integration is named explicitly in help text.

## FoF Widgets Core bridge

Both directions are supported when Widgets Core is enabled:

1. Add a `fof` instance in the homepage editor and select a registered FoF widget. It uses the provider's own component, state and availability checks. FoF widget-specific configuration and permissions remain with its provider. Providers that require another page's state may need their own homepage adaptation.
2. Each enabled native instance, including those in **Configuration only**, is registered in FoF's available-widget store as `edgeinfinity-diy-homepage:home-<instance-id>`. Place it through FoF's editor to render the same configured instance on other supported pages. To customize FoF independently, duplicate the homepage instance into **Configuration only**, customize that copy, and select its ID in FoF. Each copy has its own title, heading style, content and background. Refresh the editor after changing its configuration. Each export is unique in FoF's layout.

**Imported headings:** In **Heading and navigation link**, **Enable override** defaults to off (also when the JSON field is absent). Off preserves the provider’s original heading content, DOM, subtitle placement, links and display mode. Heading style remains independent: Standard uses the provider’s original appearance, Emphasized changes only typography and colors on its root standard FoF heading, and Inherit follows the page appearance setting. Nested content headings are not styled. On uses the same title, subtitle, icon/image, link and heading visibility controls and layout as native homepage widgets, including text variables; the chosen heading style still applies. This replaces the header for this homepage instance only; other instances and FoF placements keep their own headers. Turning it off retains the saved override values. The JSON flag is the boolean overrideHeading on the widget, not in settings.

Standard FoF providers use their existing header() hook through a cached, isolated subclass; their loading, permission checks, content and lifecycle still run. Providers without that hook retain their component and use a separate DIY heading with only the direct standard FoF title slot hidden. Completely custom markup without a root standard FoF title slot may require provider-specific integration for heading style or replacement; leave override off to preserve its content and layout. Collapsed FoF editors display the selected registered ID, including when a custom title is saved.

The homepage configuration and FoF placement configuration are independent. Removing a provider from FoF's layout does not hide an existing homepage import; disable or remove that import in the homepage editor separately. Removing or renaming a native instance leaves any old FoF placement reference inactive; remove that reference in FoF's editor. Moving an instance between regions preserves its ID and FoF references. FoF-import instances are never exported back into FoF, preventing recursive bridges. Exported instances use their own saved heading style, including the page default when set to inherit; the bridge does not force FoF headings. FoF's automatic top/bottom/right sections are suppressed on the homepage so that its own regions determine placement; existing left navigation is preserved. Audience restrictions, widget availability and the installed provider's permissions still apply.

The adapter includes a scoped compatibility adjustment for FoF 2.0.2's editor so that unique exports starting in the store can be dragged into a placement.

## Development

From `js/`, run `npm ci` and `npm run build` (or `npm run dev` while developing). Recompile Flarum's frontend assets using the target forum's normal workflow after changing JS or LESS. Rebuild and reload both frontends after registry changes.

From a full source checkout, run `composer install`, `composer validate --strict` and `composer test`. The tests cover configuration validation, three-state/legacy route middleware, and locale/default resources without a database. Run npm test from js/ for plain-text variables, action styles, font fallbacks and client validation. A path installation can use the host forum's dependencies with `FLARUM_VENDOR_DIR=/absolute/path/to/forum/vendor composer test`. Configuration tests alone need no Composer dependencies: `php tests/config.php`.

See [CONTRIBUTING.md](../CONTRIBUTING.md) and [RELEASING.md](../RELEASING.md) in a full Git checkout for build, CI and release procedures. Development-only files are omitted from distribution archives. Integration review also needs a running forum: guest/member routes, admin saves, data permissions, themes, responsive widths and the optional FoF bridge.

No database migration or custom table is created. Disabling the extension removes its routes and restores the core default-route behavior while retaining its settings. Export the layout before uninstalling. Version 0.1.9 has been verified on Flarum 2.0.2; review compatibility with your theme and widget providers before deployment.

## Publishing releases and Packagist automation

The admin extension page reads its version and standard header links from Composer's installed package metadata. The discussion, source and donation links come from `support.forum`, `support.source` and `funding` in `composer.json`. The author link uses `authors[].homepage` (the maintainer's [GitHub profile](https://github.com/edgeinfinity1)); the website link uses the top-level `homepage` (the [project forum](https://forum.monika.love)). Editing a local source checkout alone does not refresh the installed metadata. For a Composer path installation, keep the root requirement and any `options.versions` override aligned with the installed release, then refresh that package's installation metadata; a Flarum cache clear alone cannot correct an old installed version. The extension's own `composer.json` must still omit a fixed `version`.

Composer derives the package version from Git tags. Keep `composer.json` free of a fixed `version` field. The first public version is `v0.1.0` (Composer version `0.1.0`); use a new immutable tag for each later release. The private npm package only builds the included frontend assets and is not published to npm.

### One-time configuration

The repository is registered as [edgeinfinity/diy-homepage](https://packagist.org/packages/edgeinfinity/diy-homepage). Its GitHub Actions configuration uses:

| Actions setting | Kind | Purpose |
| --- | --- | --- |
| `PACKAGIST_USERNAME` | Repository variable | Packagist account that maintains this package; configured as `edgeinfinity` in the upstream repository. |
| `PACKAGIST_TOKEN` | Repository secret | API token belonging to that account, authorized to update the package. |

Manage these under **Settings → Secrets and variables → Actions**. Tokens belong in encrypted Secrets; do not put them in workflow YAML, Git URLs or documentation. To rotate a token, update the existing secret. A fork with another package name/repository must register its own package and adjust the publication script's package name and canonical repository URL.

### Publish a new version

1. Update `CHANGELOG.md`, `js/package.json` and the root package version in `js/package-lock.json`. Keep both lockfile version fields consistent. Update installation examples when the supported version range changes.
2. Run the checks in [CONTRIBUTING.md](../CONTRIBUTING.md), rebuild the frontend if needed, and commit the release changes. Check the installation's guest/member routes, permissions and optional providers when behavior changes.
3. Push the reviewed commit to `main` and wait for **Checks** to pass. Create and push an annotated version tag on that commit, for example `git tag -a v0.1.10 -m "DIY Homepage 0.1.10"` followed by `git push origin v0.1.10`.
4. Open **Releases → Draft a new release** on GitHub, select that existing tag, add release notes and click **Publish release**. Drafts do not trigger synchronization. Publishing a prerelease also triggers it; the supported tag suffixes are numbered alpha/beta/rc versions such as `v0.2.0-beta.1`.
5. Check the **Publish to Packagist** workflow and the version on the package page. The workflow reruns the PHP, translation, frontend-build and publication-script checks against the selected tag before requesting an update. It then waits until Packagist's Composer P2 index reports that version at the exact tagged commit. A successful HTTP update request alone does not mark the job successful. The package-details API is cached for up to twelve hours, so the workflow verifies the installation index instead.

`.github/workflows/packagist.yml` runs on `release.published`. Pushing a Git tag alone runs the normal checks; publish its GitHub Release to start this synchronization workflow. The workflow uses read-only GitHub permissions, supplies Packagist credentials only to its update step, and sends them in an HTTPS authorization header. No token appears in a request URL. Packagist reads the source and distribution from the public GitHub repository.

### Retry and troubleshoot

Under **Actions → Publish to Packagist → Run workflow**, choose the default branch and enter an existing version tag, such as `v0.1.0`. This reruns validation and synchronization without creating another release or moving a tag. The retry uses the default branch's current publication scripts while checking the original tagged package, so automation fixes also apply to older releases. You can rerun a failed release workflow when its automation has not changed; use the default-branch manual entry after an automation fix. Keep published tags unchanged; ship a new patch release to correct published package code.

A missing variable/secret, tag/frontend version mismatch, failed check or HTTP authentication error stops publication. Check the Actions settings and Packagist package ownership for HTTP 401/403. Temporary service errors are retried; if indexing takes longer than the verification window, inspect Packagist and retry the workflow. After success, `composer show edgeinfinity/diy-homepage --all` should list the new version.

Publishing updates Composer's package index. It does not deploy code or change settings on forums using this extension; administrators update their own installations with Composer.

## License

MIT. See [LICENSE](../LICENSE).
