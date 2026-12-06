import app from 'flarum/forum/app';

const listeners = new Set();
let channel;
let subscribed = false;
const events = [
  'Flarum\\Discussion\\Event\\Started', 'Flarum\\Post\\Event\\Posted', 'discussionRestored', 'postRestored',
  'discussionRenamed', 'revisedEvent', 'taggedEvent', 'lockedEvent', 'stickiedEvent', 'discussionHidden', 'postHidden', 'removed',
];

const bindings = events.map((event) => [event, (payload) => {
  const data = payload?.data;
  if (!data || !['discussions', 'posts'].includes(data.type)) return;
  const discussion = data.type === 'discussions' ? data : data.relationships?.discussion?.data;
  const id = discussion?.id ?? (data.type === 'posts' ? payload.meta?.discussionId : null);
  if (id == null) return;
  for (const listener of listeners) listener(event, String(id), discussion);
}]);

function onSubscribed() {
  // Pusher does not replay missed events. As on All Discussions, revalidate
  // the mounted lists after the authorized channel finishes resubscribing.
  if (subscribed) for (const listener of listeners) listener('reconnected');
  subscribed = true;
}

function bindChannel(next) {
  if (next === channel) return;
  channel?.unbind('pusher:subscription_succeeded', onSubscribed);
  next.bind('pusher:subscription_succeeded', onSubscribed);
  if (next.subscribed) onSubscribed();
  if (listeners.size) {
    for (const [event, handler] of bindings) {
      channel?.unbind(event, handler);
      next?.bind(event, handler);
    }
  }
  channel = next;
}

export function connectWidgetUpdates() {
  if (!app.data['flarum-realtime.release-discussion-updates']) return;
  // Realtime owns the authorized channel and replaces it after a forced reconnect.
  flarum.reg.onLoad('flarum-realtime', 'forum/RealtimeState', (state) => {
    state.onUserChannelReady(bindChannel);
    state.onPublicChannelReady(bindChannel);
  });
}

export function listenToWidgetActivity(listener) {
  if (!listeners.size) for (const [event, handler] of bindings) channel?.bind(event, handler);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) for (const [event, handler] of bindings) channel?.unbind(event, handler);
  };
}
