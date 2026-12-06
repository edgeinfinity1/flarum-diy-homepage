import Component from 'flarum/common/Component';
import app from 'flarum/forum/app';

// Key digits by their distance from the units column. A carry across a
// thousands separator keeps every existing decimal place on its own reel.
function columns(formatted, digits) {
  const characters = Array.from(formatted);
  let place = characters.filter((character) => digits.includes(character)).length;
  return characters.map((character) => {
    const digit = digits.indexOf(character);
    const key = digit < 0 ? `separator-${place}-${character}` : --place;
    return { key, character, digit };
  });
}

class CountDigit extends Component {
  oncreate(vnode) {
    super.oncreate(vnode);
    this.roll(null);
  }

  onupdate(vnode) {
    super.onupdate(vnode);
    this.roll(this.lastDigit);
  }

  roll(from) {
    const { digit, initial, direction, digits } = this.attrs;
    this.lastDigit = digit;
    if (!this.element.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.stop();
      return;
    }
    if (from === null && initial) from = 0;
    if (from === digit) return;
    this.stop();

    // A new leading column arrives from a blank. On first paint each wheel
    // counts up from zero. A decreasing total rolls in the opposite direction.
    const frames = [];
    if (from === null) {
      frames.push('\u00a0', digits[digit]);
    } else {
      const steps = ((digit - from) * direction + 10) % 10;
      for (let step = 0; step <= steps; step++) frames.push(digits[(from + step * direction + 10) % 10]);
    }
    if (direction < 0) frames.reverse();
    const reel = document.createElement('span');
    reel.className = 'DiyHome-digitReel';
    for (const glyph of frames) {
      const face = document.createElement('span');
      face.textContent = glyph;
      reel.appendChild(face);
    }
    this.reel = reel;
    this.element.appendChild(reel);
    const end = `translateY(-${(frames.length - 1) * 100 / frames.length}%)`;
    const keyframes = direction > 0 ? [{ transform: 'none' }, { transform: end }] : [{ transform: end }, { transform: 'none' }];
    this.animation = reel.animate(keyframes, { duration: initial ? 850 : 420, easing: 'cubic-bezier(.2,.65,.3,1)', fill: 'both' });
    this.animation.onfinish = () => this.stop();
  }

  stop() {
    if (!this.animation) return;
    this.animation.onfinish = null;
    this.animation.cancel();
    this.reel.remove();
    this.animation = null;
  }

  onremove(vnode) {
    this.stop();
    super.onremove(vnode);
  }

  view() {
    return m('span.DiyHome-digit', m('span.DiyHome-digitFace', this.attrs.digits[this.attrs.digit]));
  }
}

class MechanicalCount extends Component {
  oninit(vnode) {
    super.oninit(vnode);
    this.digits = Array.from({ length: 10 }, (_, n) => this.attrs.format(n));
  }

  view() {
    const { value, format } = this.attrs;
    const initial = this.value === undefined;
    if (this.value !== value) {
      this.direction = value < this.value ? -1 : 1;
      this.value = value;
      this.columns = columns(format(value), this.digits);
    }
    return m('span.DiyHome-countValue', this.columns.map(({ key, character, digit }) =>
      digit < 0 ? m('span', { key }, character)
        : m(CountDigit, { key, digit, initial, direction: this.direction, digits: this.digits })
    ));
  }
}

class TraditionalCount extends Component {
  oncreate(vnode) {
    super.oncreate(vnode);
    const { value, format } = this.attrs;
    this.target = value;
    const output = this.element.lastElementChild;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (value <= 0 || motion.matches) {
      output.textContent = format(value);
      return;
    }

    // CommunityPulse counts the whole value up once over 1.2 s with easeOutCubic.
    // Only the visible text changes per frame, outside the page redraw cycle.
    output.textContent = format(0);
    const start = performance.now();
    const tick = (now) => {
      const progress = motion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 1200));
      output.textContent = format(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  onupdate(vnode) {
    super.onupdate(vnode);
    const { value, format } = this.attrs;
    if (value === this.target) return;
    cancelAnimationFrame(this.frame);
    this.target = value;
    this.element.lastElementChild.textContent = format(value);
  }

  onremove(vnode) {
    cancelAnimationFrame(this.frame);
    super.onremove(vnode);
  }

  view() {
    return m('span.DiyHome-traditionalCount', [
      m('span.DiyHome-countWidth', this.attrs.format(this.attrs.value)),
      m('span.DiyHome-traditionalValue'),
    ]);
  }
}

export default class CountUp extends Component {
  oninit(vnode) {
    super.oninit(vnode);
    this.format = new Intl.NumberFormat(app.data.locale).format;
  }

  view() {
    const value = Number(this.attrs.value) || 0;
    const formatted = this.format(value);
    let visual = formatted;
    if (this.attrs.mode === 'mechanical') visual = m(MechanicalCount, { value, format: this.format });
    if (this.attrs.mode === 'traditional') visual = m(TraditionalCount, { value, format: this.format });
    return m('span.DiyHome-count', { role: 'img', 'aria-label': formatted }, m('span', { 'aria-hidden': 'true' }, visual));
  }
}
