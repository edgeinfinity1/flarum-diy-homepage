# DIY Homepage

**English** | [简体中文](README.zh-CN.md)

I initially built this extension to replicate the home page feature of https://discuss.flarum.org , but ended creating something even better.

So I decided to open-source this extension for everyone who want to have a beautiful homepage for their flarum deployment.

The most outstanding features of it are **Widget-ized** and **Highly customizable**, you can implement various of modern frontend aesthetic designs without having to touch the code.

This extension is also running on my own deployment: https://forum.monika.love

Notice: This extension was made with massive help of AI, but under careful human supervise and field-tested.

> Anything below this point was written by AI

Build a configurable homepage for Flarum 2. Arrange widgets, content and appearance in a visual admin editor while keeping your forum's existing left navigation.

## Screenshots

Captured in Chromium from a running Flarum 2 installation. The bilingual demonstration uses temporary example content; the pictured theme and other installed extensions are optional.

Homepage · desktop, light theme

![Homepage · desktop, light theme](docs/screenshots/home-en-light.webp)

Administration · visual layout editor

![Administration · visual layout editor](docs/screenshots/admin-en-layout.webp)

<details>
<summary>Dark theme, mobile layout and appearance controls</summary>

Homepage · dark theme

![Homepage · dark theme](docs/screenshots/home-en-dark.webp)

Homepage · mobile layout

<a href="docs/screenshots/home-en-mobile.webp"><img src="docs/screenshots/home-en-mobile.webp" alt="Homepage · mobile layout" width="390"></a>

Administration · separate light/dark backgrounds

![Administration · separate light/dark backgrounds](docs/screenshots/admin-en-design.webp)

</details>

## Features

- Four layout regions: full width, upper, main and sidebar, with an optional sticky sidebar and stacked mobile layout.
- A configuration-only area keeps fully editable widget copies off the homepage while making them available to the optional Friends of Flarum Widgets extension for placement on other pages, with independent content and heading styles.
- Built-in banners, images, notices, discussions, users, statistics, links, search and line/blank dividers.
- Custom HTML widgets for trusted administrator-authored fragments, with the existing headings, backgrounds, audiences and FoF bridge.
- Root homepage modes for everyone, guests only or disabled; plain-text variables, explicit primary/secondary buttons, separate statistics fonts and optional bottom padding/gap removal.
- Add, duplicate and reorder widgets, choose guest/member audiences, and import or export layouts as JSON.
- Independent page heading, icon and subtitle; widget backgrounds, gradients, images, text styles and actions with light/dark palettes.
- A default-on page setting can hide the Flarum banner on the DIY homepage only, without affecting All Discussions or other pages, while leaving navigation and browser-tab titles intact.
- Flarum's native discussion and user components, with permission-aware search and configurable page preloading, respecting the current user's visibility rules.
- Widget header controls stay available when collapsed; configuration tabs keep each editor focused.
- Optional two-way FoF Widgets Core bridge: use FoF widgets on the homepage or place homepage widgets in FoF layouts.
- English and Simplified Chinese translations; light, dark and high-contrast theme support.

| Widget | Use it for |
| --- | --- |
| Banner, image, notice | Welcome content, announcements, images and calls to action |
| Custom HTML | Trusted HTML content supplied by an administrator |
| Discussions | Search-based or selected discussions, optional excerpts and a featured first item |
| Users | Search-based or selected members, with optional biographies |
| Statistics | Totals, recent activity, tag discussion counts and permission-controlled online counts |
| Links, search | Navigation, compose/login actions and discussion search |
| Divider / spacer | A horizontal separator or blank space, with an optional heading |
| FoF widget | An installed and enabled FoF widget provider |

## Custom HTML

Add the widget and enter a fragment under **Content → HTML source**. Source is preserved and rendered without sanitization or text-variable interpolation; only paste trusted code and never include secrets. Each fragment allows 50,000 characters, within the existing 128 KiB configuration limit. The administrator editor shows source only. Scope CSS to the widget, for example `[data-home-widget="your-id"] .DiyHome-html`. Script tags are not a supported script loader, and PHP is not executed. HTML links use native browser behavior; supply any installation subdirectory and new-tab link attributes yourself. Existing text widgets remain plain text. See [Custom HTML](docs/DOCUMENTATION.md#custom-html) for an example.

## Installation

Requires PHP `^8.3` and Flarum `^2.0.2`. FoF Widgets Core is optional. Compiled frontend assets are included; Node.js is not needed for installation.

Install the stable package from [Packagist](https://packagist.org/packages/edgeinfinity/diy-homepage) in your Flarum directory:

```sh
composer require edgeinfinity/diy-homepage:"^0.1.9"
php flarum cache:clear
```

## Getting started

1. Enable **DIY Homepage** in the admin panel and open its settings.
2. Start with the supplied five-widget layout. Set the page heading and navigation label, then add, duplicate or rearrange widgets.
3. Choose each widget's region, audience, content and appearance. To show online counts, grant **View online member count (without identities)** on the Permissions page.
4. Click **Save Changes**, then open `/home`. Reload existing forum tabs to load the new configuration.

The **Forum root homepage** setting has three modes. With Flarum's normal All Discussions default:

| Mode | Guests visiting / | Members visiting / |
| --- | --- | --- |
| Enabled | DIY Homepage | DIY Homepage |
| Guests only | DIY Homepage | All Discussions |
| Disabled | All Discussions | All Discussions |

The Home link uses `/` when DIY Homepage is the visitor’s default. Existing `/home` links then redirect to the root and retain their query string. Other visitors use `/home` and keep their configured forum default, with All Discussions as the fallback for a global `/home` default. New installations default to guests only.

Discussion collections and statistics each have a **Real-time updates** switch in the widget’s Content tab. It defaults to on, including for existing widgets. With Flarum Realtime list updates enabled, a discussion collection shows a refresh button for matching activity and follows the configured countdown. Zero selects manual refresh for discussions. Statistics refresh as soon as activity arrives.

Online counts also refresh when a member joins FoF Online Users Widget’s presence channel, if the viewer may join it. Every reader with count permission gets a fresh count each minute while the homepage tab is visible, including guests and forums without FoF or Realtime. Each metric uses its configured activity window.

In a statistics widget’s **Loading and placeholders** tab, choose **No animation**, **Traditional** or **Mechanical clock**. Traditional is the default. It counts up once on first display, like Flarum’s CommunityPulse, then shows subsequent values immediately. Mechanical clock rolls only the digits that change. Both animated modes respect reduced motion.

Use {username}, {displayName}, {forumTitle} and {forumDescription} in display text. Visitors receive a translated Guest name. Double braces, such as {{username}}, keep the token literal. Text is escaped by the renderer; variables do not expand in URLs or queries.

Add a per-use default with `{username, "Guest"}` or `{forumDescription, "Welcome"}`. It is used when that known value is missing or empty; `{username, ""}` is allowed. Use a double-quoted JSON string. Unknown names or malformed syntax stay literal, and defaults are never expanded again. Existing tokens without defaults retain their behavior.

Button color defaults to Automatic, preserving existing styling. Divider widgets support a line or blank space, a configurable 0–300px content height, and a normal heading. Statistics labels and numbers have separate font size, family and weight controls. Both bottom-padding and bottom-gap switches are off by default. See the full documentation for the supported text fields and JSON keys.

The online-count permission grants counts only, without access to the online member list. Imported FoF widgets retain their providers' settings and permissions.

## Documentation and support

- [Full documentation](docs/DOCUMENTATION.md): detailed configuration, backgrounds and text, statistics permissions, JSON format, custom widgets and the FoF bridge.
- [Changelog](CHANGELOG.md), [contributing](CONTRIBUTING.md) and [release procedure](RELEASING.md).
- [Report an issue](https://github.com/edgeinfinity1/flarum-diy-homepage/issues) with your Flarum/PHP versions and steps to reproduce it.

## License

[MIT](LICENSE).

Imported FoF headings keep their original content and layout by default. **Heading style** always applies to standard FoF headings, independently of **Enable override**. Enable **Heading and navigation link → Enable override** to customize the title, subtitle, icon, link and visibility using the homepage heading layout for that instance. Other FoF placements stay unchanged. Collapsed FoF editor rows also show the concrete registered widget ID.
