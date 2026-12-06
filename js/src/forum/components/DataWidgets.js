import app from 'flarum/forum/app';
import Component from 'flarum/common/Component';
import Link from 'flarum/common/components/Link';
import Avatar from 'flarum/common/components/Avatar';
import Tooltip from 'flarum/common/components/Tooltip';
import username from 'flarum/common/helpers/username';
import DiscussionListItem from 'flarum/forum/components/DiscussionListItem';
import Button from 'flarum/common/components/Button';
import Icon from 'flarum/common/components/Icon';
import { truncate } from 'flarum/common/utils/string';
import { t, ids, limit, statsAnimationMode } from '../../common/utils';
import { discussionCollection, mayEnterCollection } from '../discussionCollection';
import { listenToWidgetActivity } from '../widgetActivity';
import { listenToOnlineActivity } from '../onlineActivity';
import PostExcerpt from './PostExcerpt';
import CountUp from './CountUp';
import { defaultStats, statLabel } from '../../common/presentation';
import { statsFontStyle } from '../../common/widgetOptions';
import { displayText } from '../../common/utils';

class HomepageDiscussionListItem extends DiscussionListItem {
  oninit(vnode) {
    super.oninit(vnode);
    this.subtree.check(
      () => this.attrs.showExcerpt,
      () => this.attrs.featured,
      () => this.attrs.discussion.firstPost()?.freshness,
      () => this.attrs.discussion.lastPost()?.freshness,
    );
  }

  infoItems() {
    const items = super.infoItems();
    if (!this.attrs.showExcerpt || this.attrs.featured) {
      // The switch applies even if another route populated the store. Featured
      // excerpts live outside the native row, avoiding nested/duplicate links.
      items.remove('excerpt');
      items.remove('excerptM');
    } else if (!flarum.extensions['fof-synopsis'] && !items.has('excerpt')) {
      const post = this.attrs.discussion.firstPost();
      if (post?.contentType() === 'comment') items.add('excerpt', truncate(post.contentPlain() || '', 200), -100);
    }
    return items;
  }
}

class DataWidget extends Component {
  oninit(vnode) {
    super.oninit(vnode);
    this.revision = 0;
    this.loading = true;
    this.records = [];
    const initial = app.data.diyHomepageData?.[this.attrs.widget.id];
    if (initial?.type === this.attrs.widget.type && window.location.href === app.initialRoute) {
      this.records = initial.type === 'stats' ? initial.payload.items : app.store.pushPayload(initial.payload);
      delete app.data.diyHomepageData[this.attrs.widget.id];
      this.loading = false;
    } else {
      this.load();
    }
  }

  async load(background = false, ...args) {
    const revision = ++this.revision;
    if (!background) this.loading = true;
    try {
      const records = await this.fetch(...args);
      if (this.revision === revision) {
        this.records = records;
        this.error = false;
      }
      return true;
    } catch {
      if (this.revision !== revision) return true;
      if (!background || this.loading) this.error = true;
      return false;
    } finally {
      if (this.revision === revision) {
        this.loading = false;
        m.redraw();
      }
    }
  }

  onremove(vnode) {
    ++this.revision;
    super.onremove(vnode);
  }

  status() {
    if (this.loading) return this.placeholder();
    if (this.error) return m('div.DiyHome-empty', [
      m('p', t('forum.load_error')),
      m(Button, { className: 'Button Button--text', icon: 'fas fa-rotate-right', onclick: () => this.load() }, t('forum.retry')),
    ]);
    if (!this.records.length) return m('p.DiyHome-empty', t('forum.empty'));
    return null;
  }

  placeholder() {
    const settings = this.attrs.settings;
    const discussions = this.attrs.widget.type === 'discussions';
    return m('div.DiyHome-loading', { 'aria-busy': 'true', role: 'status' }, [
      m('span.sr-only', t('forum.loading')),
      m('div', { 'aria-hidden': 'true' }, Array.from({ length: limit(settings.limit) }, (_, i) =>
        m('div.DiyHome-skeletonRow', { className: discussions ? 'DiyHome-skeletonRow--discussion' + (settings.showExcerpt !== false ? ' DiyHome-skeletonRow--excerpt' : '') + (settings.featured && i === 0 ? ' DiyHome-skeletonRow--featured' : '') : '' }, [
          m('span.DiyHome-skeleton.DiyHome-skeletonAvatar'),
          m('div.DiyHome-skeletonLines', [m('span.DiyHome-skeleton'), m('span.DiyHome-skeleton'), discussions && settings.showExcerpt !== false && m('span.DiyHome-skeleton')]),
        ]))),
    ]);
  }
}

class RealtimeDataWidget extends DataWidget {
  oninit(vnode) {
    super.oninit(vnode);
    if (this.attrs.settings.realtime !== false && app.data['flarum-realtime.release-discussion-updates']) {
      this.unsubscribe = listenToWidgetActivity((...args) => this.activity(...args));
    }
  }

  onremove(vnode) {
    this.unsubscribe?.();
    this.unsubscribe = null;
    super.onremove(vnode);
  }
}

export class DiscussionsWidget extends RealtimeDataWidget {
  oninit(vnode) {
    this.pending = new Set();
    this.candidates = new Map();
    this.eventNumber = 0;
    super.oninit(vnode);
  }

  queueUpdate(id) {
    if (this.pending.has(id)) return;
    this.pending.add(id);
    this.startCountdown();
    m.redraw();
  }

  startCountdown() {
    const seconds = Number(app.forum.attribute('flarum-realtime.release-discussion-updates-interval'));
    if (!(seconds > 0) || this.timer || this.refreshing || this.retry || !this.pending.size) return;
    this.seconds = seconds;
    const deadline = Date.now() + seconds * 1000;
    this.timer = setInterval(() => {
      this.seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (this.seconds === 0) this.release();
      else m.redraw();
    }, 1000);
  }

  async release(reconnected = false) {
    if (this.refreshing || (!reconnected && !this.pending.size)) return;
    clearInterval(this.timer);
    this.timer = null;
    const batch = this.pending;
    this.pending = new Set();
    this.refreshing = true;
    this.retry = false;
    const success = await this.load(true);
    if (!this.unsubscribe) return;
    this.refreshing = false;
    if (!success && batch.size) {
      for (const id of batch) this.pending.add(id);
      this.retry = true;
    }
    this.startCountdown();
    m.redraw();
  }

  updateButton() {
    if (!this.pending.size || this.refreshing) return null;
    const auto = !!this.timer;
    const label = this.retry ? t('forum.refresh_retry') : app.translator.trans('flarum-realtime.forum.push.discussion-list-new-activity' + (auto ? '-with-auto-release' : ''), {
      count: this.pending.size, releaseTimeout: this.seconds,
    });
    return m(Button, { className: 'Button DiscussionList-update', 'aria-live': 'polite', 'aria-atomic': 'true', onclick: () => this.release() }, label);
  }

  view() {
    return [this.updateButton(), this.content()];
  }

  fetch() {
    const revision = this.revision;
    return discussionCollection(this.attrs.settings, false, () => this.revision === revision);
  }

  discard(id) {
    if (!this.pending.delete(id)) return;
    if (!this.pending.size) {
      clearInterval(this.timer);
      this.timer = null;
      this.retry = false;
    }
    m.redraw();
  }

  activity(event, id, discussion) {
    if (event === 'reconnected') return this.release(true);
    const displayed = this.records.some((record) => record.id() === id);
    if (event === 'removed') {
      this.candidates.delete(id);
      this.discard(id);
      // An item the reader lost access to must leave immediately, even in
      // manual mode. With a removed post the row can contain its excerpt.
      if (displayed || this.loading || this.refreshing) {
        this.records = this.records.filter((record) => record.id() !== id);
        m.redraw();
        this.load(true);
      }
      return;
    }
    if (displayed) return this.queueUpdate(id);
    if (!mayEnterCollection(this.attrs.settings, this.records, id, discussion)) {
      this.candidates.delete(id);
      this.discard(id);
      return;
    }
    this.candidates.set(id, ++this.eventNumber);
    this.scheduleCheck();
  }

  scheduleCheck(delay = 200) {
    if (!this.checking && !this.checkTimer && this.candidates.size) {
      this.checkTimer = setTimeout(() => this.checkCandidates(), delay);
    }
  }

  async checkCandidates() {
    this.checkTimer = null;
    this.checking = true;
    const batch = new Map(this.candidates);
    try {
      const visible = new Set(await discussionCollection(this.attrs.settings, true));
      if (!this.unsubscribe) return;
      for (const [id, event] of batch) {
        if (this.candidates.get(id) !== event) continue;
        this.candidates.delete(id);
        if (visible.has(id)) this.queueUpdate(id);
        else this.discard(id);
      }
      this.checkFailed = false;
    } catch {
      // Retry one transient failure, then retain the candidates until the
      // next event. A failed membership check must never announce a match.
      if (this.checkFailed) return;
      this.checkFailed = true;
    } finally {
      this.checking = false;
    }
    if (this.unsubscribe) this.scheduleCheck(this.checkFailed ? 1500 : 200);
  }

  onremove(vnode) {
    clearTimeout(this.checkTimer);
    clearInterval(this.timer);
    this.candidates.clear();
    super.onremove(vnode);
  }

  content() {
    const status = this.status();
    if (status) return status;
    const featured = !!this.attrs.settings.featured;
    const showExcerpt = this.attrs.settings.showExcerpt !== false;
    const sort = this.attrs.settings.sort === '-createdAt' ? 'newest' : this.attrs.settings.sort === '-commentCount' ? 'replies' : 'latest';
    return m('div.DiscussionList.DiyHome-discussions', this.records.map((discussion, i) => {
      const isFeatured = featured && i === 0;
      return m('article.DiyHome-discussion', { key: discussion.id(), className: isFeatured ? 'DiyHome-discussion--featured' : '' }, [
        m(HomepageDiscussionListItem, { discussion, params: { sort }, slidable: false, featured: isFeatured, showExcerpt }),
        isFeatured && m('div.DiyHome-featuredBody', [
          showExcerpt && discussion.firstPost() && m(PostExcerpt, { post: discussion.firstPost() }),
          m(Link, { href: app.route.discussion(discussion), className: 'DiyHome-readMore' }, [
            t('forum.read_more'), m(Icon, { name: 'fas fa-arrow-right' }),
          ]),
        ]),
      ]);
    }));
  }
}

export class UsersWidget extends DataWidget {
  async fetch() {
    const settings = this.attrs.settings;
    const selected = ids(settings.ids).slice(0, limit(settings.limit));
    const options = { errorHandler: () => {} };
    if (selected.length) {
      const results = await Promise.allSettled(selected.map((id) => app.store.find('users', id, {}, options)));
      const failure = results.find((result) => result.status === 'rejected' && ![403, 404].includes(result.reason?.status));
      if (failure && results.every((result) => result.status === 'rejected')) throw failure.reason;
      return results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
    }
    const params = {
      page: { limit: limit(settings.limit), total: 0 },
      sort: ['-joinedAt', '-commentCount', '-discussionCount'].includes(settings.sort) ? settings.sort : '-joinedAt',
    };
    if (settings.query) params.filter = { q: settings.query };
    return app.store.find('users', params, undefined, options);
  }

  view() {
    const status = this.status();
    if (status) return status;
    return m('ul.DiyHome-users', this.records.map((user) => m('li', { key: user.id() }, m(Link, {
      href: app.route.user(user),
      className: 'DiyHome-user',
    }, [
      m(Tooltip, { text: user.displayName(), position: 'left', container: 'body' }, m(Avatar, { user, title: '' })),
      m('div.DiyHome-userIdentity', [
        m('span.DiyHome-userName', username(user)),
        this.attrs.settings.showBio && user.attribute('bio')
          ? m('span.DiyHome-userDetail', user.attribute('bio'))
          : m('span.DiyHome-userDetail', t('forum.user_posts', { count: user.commentCount() || 0 })),
      ]),
      m(Icon, { name: 'fas fa-angle-right' }),
    ]))));
  }
}

export class StatsWidget extends RealtimeDataWidget {
  oninit(vnode) {
    super.oninit(vnode);
    const settings = this.attrs.settings;
    this.metrics = settings.stats || defaultStats();
    this.onlineIds = new Set(this.metrics.filter((item) => item.metric === 'online' && item.enabled !== false).map((item) => item.id));
    const hasOnline = this.loading || this.records.some((row) => this.onlineIds.has(row.id));
    if (settings.realtime !== false && this.onlineIds.size && hasOnline && app.forum.attribute('diyHomepage.canViewOnlineCount')) {
      this.stopOnline = listenToOnlineActivity(() => this.load(true, 'online'));
    }
  }

  onremove(vnode) {
    this.stopOnline?.();
    this.stopOnline = null;
    super.onremove(vnode);
  }

  activity() {
    this.load(true);
  }

  // Serialize both request types. A pending full snapshot covers any online
  // updates received before that read starts.
  async load(background = false, scope = 'all') {
    if (this.reading) {
      if (this.nextRead !== 'all') this.nextRead = scope;
      return;
    }
    this.reading = true;
    try {
      do {
        this.nextRead = null;
        await super.load(background, this.error ? 'all' : scope);
        scope = this.nextRead;
        background = true;
      } while (scope && (this.unsubscribe || this.stopOnline) && (scope === 'all' || (this.stopOnline && !document.hidden)));
    } finally {
      this.reading = false;
    }
  }

  async fetch(scope) {
    const params = { widget: this.attrs.widget.id };
    if (scope === 'online') params.only = 'online';
    const { items } = await app.request({ url: app.forum.attribute('apiUrl') + '/diy-homepage/stats', params, background: true, errorHandler: () => {} });
    if (this.stopOnline && !items.some((row) => this.onlineIds.has(row.id))) {
      this.stopOnline();
      this.stopOnline = null;
    }
    if (scope !== 'online') return items;
    const byId = new Map(this.records.map((row) => [row.id, row]));
    // Replace the online portion wholesale: revoked or disabled rows disappear.
    for (const id of this.onlineIds) byId.delete(id);
    for (const row of items) if (this.onlineIds.has(row.id)) byId.set(row.id, row);
    return this.metrics.map((item) => byId.get(item.id)).filter(Boolean);
  }

  view() {
    if (this.loading) return this.placeholder();
    const status = this.status();
    if (status) return status;
    return m('dl.DiyHome-stats', this.records.map((stat) => m('div', { key: stat.id }, [
      m('dt', { style: statsFontStyle(this.attrs.settings, 'label') }, [stat.icon && m(Icon, { name: stat.icon }), displayText(stat.label)]),
      m('dd', { style: statsFontStyle(this.attrs.settings, 'number') }, m(CountUp, { value: stat.count, mode: statsAnimationMode(this.attrs.settings.animateNumbers) })),
    ])));
  }

  placeholder() {
    const stats = (this.attrs.settings.stats || defaultStats()).filter((item) => item.enabled !== false
      && (item.metric !== 'online' || app.forum.attribute('diyHomepage.canViewOnlineCount'))
      && (item.metric !== 'tagDiscussions' || flarum.extensions['flarum-tags']));
    return m('dl.DiyHome-stats.DiyHome-loading', { 'aria-busy': 'true', 'aria-label': t('forum.loading') }, stats.map((item) =>
      m('div', { key: item.id }, [
        m('dt', { style: statsFontStyle(this.attrs.settings, 'label') }, [item.icon && m(Icon, { name: item.icon }), item.label ? displayText(item.label) : statLabel(item)]),
        m('dd', { style: statsFontStyle(this.attrs.settings, 'number') }, m('span.DiyHome-skeleton.DiyHome-skeletonNumber', { 'aria-hidden': 'true' }, '\u00a0')),
      ])));
  }
}
