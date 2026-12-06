import app from 'flarum/forum/app';

const listeners = new Set();
const interval = 60_000;
const channelName = 'presence-online';
let nextRead, timer;
let socket, channel, ownsChannel, subscribed, watchingRealtime;

function schedule() {
  clearTimeout(timer);
  if (!document.hidden && listeners.size) timer = setTimeout(refresh, Math.max(0, nextRead - Date.now()));
}

function refresh() {
  if (document.hidden || !listeners.size) return;
  nextRead = Date.now() + interval;
  for (const listener of listeners) listener();
  schedule();
}

// FoF's roster contains only subscribers. A join is a hint to re-read each
// widget's server-side time windows. A departure ages out through the timer.
function onArrival() {
  const due = Date.now() + 2000 + Math.random() * 3000;
  if (due < nextRead) {
    nextRead = due;
    schedule();
  }
}

function onSubscribed() {
  if (subscribed) onArrival();
  subscribed = true;
}

function detachChannel() {
  if (!channel) return;
  channel.unbind('pusher:member_added', onArrival);
  channel.unbind('pusher:subscription_succeeded', onSubscribed);
  // FoF keeps the subscription once its first widget mounts, including if
  // that happened after this widget opened the channel.
  const provider = flarum.reg.checkModule('fof-online-users-widget', 'common/onlineUsersState');
  if (ownsChannel && provider?.wanted === false && socket.channel(channelName) === channel) socket.unsubscribe(channelName);
  channel = socket = null;
}

function bindPresence() {
  const next = app.websocket;
  if (!listeners.size || !next || !app.forum.attribute('canJoinOnlineUsersPresence') || next === socket) return;
  detachChannel();
  socket = next;
  const existing = socket.channel(channelName);
  // Unmounting during Pusher auth leaves a cancelled subscription pending.
  // A quick return must reinstate it before the server acknowledges the join.
  ownsChannel = !existing || existing.subscriptionCancelled === true;
  channel = ownsChannel ? socket.subscribe(channelName) : existing;
  channel.bind('pusher:member_added', onArrival);
  channel.bind('pusher:subscription_succeeded', onSubscribed);
  if (channel.subscribed) onSubscribed();
}

export function listenToOnlineActivity(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    nextRead = Date.now() + interval;
    document.addEventListener('visibilitychange', schedule);
    schedule();
    if (app.session.user && app.forum.attribute('canJoinOnlineUsersPresence')
        && 'fof-online-users-widget' in flarum.extensions && 'flarum-realtime' in flarum.extensions) {
      if (!watchingRealtime) {
        watchingRealtime = true;
        flarum.reg.onLoad('flarum-realtime', 'forum/RealtimeState', (state) => state.onUserChannelReady(bindPresence));
      }
      bindPresence();
    }
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', schedule);
    detachChannel();
    subscribed = false;
  };
}
