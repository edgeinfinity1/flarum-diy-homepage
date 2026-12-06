import app from 'flarum/forum/app';
import { ids, limit } from '../common/utils';

function queryFilter(settings) {
  return settings.query ? app.search.gambits.apply('discussions', { q: settings.query }) : undefined;
}

// Reject a definite tag mismatch from the event itself. Unresolved slugs,
// incomplete payloads and other search gambits are checked by the collection API.
export function mayEnterCollection(settings, records, id, discussion) {
  const selected = ids(settings.ids);
  if (selected.includes(id)) return true;
  if (records.filter((row) => selected.includes(row.id())).length >= limit(settings.limit)) return false;
  const tags = discussion?.relationships?.tags?.data;
  if (!settings.query || !Array.isArray(tags)) return true;
  const groups = queryFilter(settings)?.tag;
  if (!Array.isArray(groups)) return true;
  return groups.every((group) => String(group).split(',').some((slug) => {
    if (slug === 'untagged') return tags.length === 0;
    const tag = app.store.getBy('tags', 'slug', slug);
    return !tag || tags.some((ref) => ref.id === tag.id());
  }));
}

// Membership checks use the same permissions, gambits, pin order, limit and
// pagination as rendering. Sparse responses never touch shared store models.
export async function discussionCollection(settings, idsOnly = false, current = () => true) {
  const selected = ids(settings.ids);
  const count = limit(settings.limit);
  const include = ['user', 'lastPostedUser', ...(flarum.extensions['flarum-tags'] ? ['tags'] : [])];
  if (settings.showExcerpt !== false) {
    include.push(app.forum.attribute('synopsis.excerpt_type') === 'last' ? 'lastPost' : 'firstPost');
    if (settings.featured) include.push('firstPost');
  }
  const params = {
    sort: ['-lastPostedAt', '-createdAt', '-commentCount'].includes(settings.sort) ? settings.sort : '-lastPostedAt',
    include: idsOnly ? '' : [...new Set(include)].join(','),
    ...(idsOnly ? { fields: { discussions: 'slug' } } : {}),
  };
  const documents = [];
  const find = async (filter, size, offset = 0) => {
    const payload = await app.request({
      url: app.forum.attribute('apiUrl') + '/discussions',
      params: { ...params, ...(filter ? { filter } : {}), page: { limit: size, offset, total: 0 } },
      background: true, errorHandler: () => {},
    });
    if (!idsOnly) documents.push(payload);
    return payload;
  };

  const result = new Set();
  if (selected.length) {
    const pinned = await find({ id: selected.join(',') }, selected.length);
    const visible = new Set(pinned.data.map((row) => row.id));
    for (const id of selected) if (visible.has(id) && result.size < count) result.add(id);
  }
  const filter = queryFilter(settings);
  let offset = 0;
  while (result.size < count) {
    const page = await find(filter, count + result.size, offset);
    for (const row of page.data) {
      result.add(row.id);
      if (result.size === count) break;
    }
    if (!page.data.length || !page.links?.next) break;
    offset += page.data.length;
  }
  if (idsOnly) return [...result];
  if (!current()) return [];
  documents.forEach((payload) => app.store.pushPayload(payload));
  return [...result].map((id) => app.store.getById('discussions', id));
}
