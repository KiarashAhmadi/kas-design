// The playground: one card per interaction pattern, each on a stage that looks through to the
// wallpaper so the glass has something real to bend.

const FAMILIES = ['actions', 'inputs', 'overlays'];

export function buildPlayground({ glass, ui, toggleTheme, openStudio, families }) {
  const { h, icon } = ui;
  const cards = [];
  const say = (title, desc) => ui.toast({ title, desc });
  const stage = (...kids) => h('div', { class: 'stage', 'data-plate': 'art' }, kids);
  const column = (...kids) => h('div', { class: 'stage column', 'data-plate': 'art' }, kids);
  const row = (...kids) => h('div', { class: 'card-row' }, kids);
  const glassBtn = (label, glyph, attrs = {}) => h('button', { class: 'btn', type: 'button', 'data-glass': 'clear', ...attrs }, glyph ? icon(glyph) : null, label);
  const check = (label, attrs = {}) =>
    h('label', { class: `check ${attrs.child ? 'child' : ''}`, 'data-c': 'check' },
      h('input', { class: 'sr', type: 'checkbox', checked: attrs.checked }),
      h('span', { class: 'check-box' }, svg('<path class="tick" d="M5 10.5l3.4 3.4L15 7"/><path class="dash" d="M5.5 10h9"/>')),
      h('span', { text: label }),
    );
  const toggle = (label, on) =>
    h('label', { class: 'switch', 'data-c': 'switch' },
      h('span', { text: label }),
      h('input', { class: 'sr', type: 'checkbox', role: 'switch', checked: on }),
      h('span', { class: 'switch-track', 'data-plate': true }, h('span', { class: 'switch-knob', 'data-glass': 'lens' })),
    );

  function svg(paths) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('viewBox', '0 0 20 20');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = paths;
    return el;
  }

  const patterns = [
    // ── Actions and navigation ──────────────────────────────────────────────────────────────────
    {
      family: 'actions', verb: 'Press', name: 'Button',
      note: 'Hover, then press. Glass swells, leans toward the pointer, and squashes from pill to squircle. Every button answers with a ripple.',
      build: () => [
        stage(
          h('button', { class: 'btn', type: 'button', 'data-glass': 'tinted', onclick: () => say('Published') }, icon('publish'), 'Publish'),
          glassBtn('Preview', 'visibility', { onclick: () => say('Preview opened') }),
          h('button', { class: 'btn btn-icon', type: 'button', 'data-glass': 'clear', 'aria-label': 'Like', 'aria-pressed': 'false', onclick: (e) => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true')) }, icon('favorite')),
        ),
        row(
          h('button', { class: 'btn btn-filled', type: 'button', text: 'Filled' }),
          h('button', { class: 'btn btn-tonal', type: 'button', text: 'Tonal' }),
          h('button', { class: 'btn btn-outlined', type: 'button', text: 'Outlined' }),
          h('button', { class: 'btn btn-text', type: 'button', text: 'Text' }),
        ),
      ],
    },
    {
      family: 'actions', verb: 'Create', name: 'Floating action button',
      note: 'Tinted glass reads over any backdrop. Press either form: the compact one softens, the extended one tightens.',
      build: () => [
        stage(
          h('button', { class: 'fab', type: 'button', 'data-glass': 'tinted', 'aria-label': 'New wallpaper', onclick: () => say('New wallpaper started') }, icon('add')),
          h('button', { class: 'fab fab-ext', type: 'button', 'data-glass': 'tinted', onclick: () => say('New collection started') }, icon('edit'), h('span', { text: 'New collection' })),
        ),
      ],
    },
    {
      family: 'actions', verb: 'Commit', name: 'Action pill',
      note: 'A droplet buds from the pill while it works, joined by a liquid neck, then merges back. A failure waits for you to retry.',
      build() {
        let fail = false;
        const pill = h('div', { class: 'action-pill' });
        ui.ActionPill(pill, {
          labels: { idle: 'Publish', working: 'Publishing…', success: 'Published', error: 'Try again', failed: 'Publishing failed.' },
          icons: { idle: 'rocket_launch', working: 'rocket', success: 'check', error: 'error' },
          run: () => new Promise((resolve, reject) => {
            const end = fail ? reject : resolve;
            // Only the next run fails, so the retry it offers can succeed.
            if (fail) chip.click();
            setTimeout(end, 1500);
          }),
        });
        const chip = h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', 'data-c': 'chip' }, 'Fail the next run');
        chip.addEventListener('change', (e) => (fail = e.detail.pressed));
        return [stage(pill), row(chip)];
      },
    },
    {
      family: 'actions', verb: 'Share', name: 'Connected button group',
      note: 'Three coupled lenses melt into one outline. The selected one takes a tint.',
      build: () => [
        stage(
          h('div', { class: 'group', role: 'radiogroup', 'aria-label': 'Alignment', 'data-melt': '8', 'data-c': 'group' },
            ['left', 'center', 'right'].map((side, i) =>
              h('button', { class: 'seg', type: 'button', role: 'radio', 'data-glass': i ? 'clear' : 'tinted', 'data-value': side, 'aria-checked': String(!i), 'aria-label': `Align ${side}` }, icon(`format_align_${side}`)),
            ),
          ),
        ),
        row(
          h('div', { class: 'group', role: 'toolbar', 'aria-label': 'Text style', 'data-plate': true, 'data-c': 'group' },
            ['bold', 'italic', 'underlined'].map((style) => h('button', { class: 'seg', type: 'button', 'data-value': style, 'aria-pressed': 'false', 'aria-label': style === 'underlined' ? 'Underline' : style[0].toUpperCase() + style.slice(1) }, icon(`format_${style}`))),
          ),
        ),
      ],
    },
    {
      family: 'actions', verb: 'Travel', name: 'Tabs with a travelling lens',
      note: 'The lens glides to the new tab, stretching with its speed, and bends the labels it passes on the way.',
      build() {
        const panel = h('p', { class: 'stage-hint body-s', 'data-glass': 'clear', style: 'width:auto;padding:6px 14px;border-radius:999px', role: 'status' });
        const copy = { day: 'Today: 3 wallpapers saved', week: 'This week: 14 wallpapers saved', month: 'This month: 52 wallpapers saved' };
        const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Range', 'data-plate': true, 'data-c': 'tabs' },
          h('span', { class: 'lens', 'data-glass': 'lens' }),
          Object.keys(copy).map((key, i) => h('button', { class: 'tab', type: 'button', role: 'tab', 'data-value': key, 'aria-selected': String(!i) }, key[0].toUpperCase() + key.slice(1))),
        );
        tabs.addEventListener('change', (e) => (panel.textContent = copy[e.detail.value]));
        panel.textContent = copy.day;
        return [column(tabs, panel)];
      },
    },
    {
      family: 'actions', verb: 'Tag', name: 'Badge and filter chip',
      note: 'Status badges are tonal. Filter chips over media are clear glass that takes a tint and a check when on.',
      build: () => [
        stage(
          ['Nature', 'Abstract', 'Minimal'].map((name, i) => {
            const chip = h('button', { class: 'chip', type: 'button', 'data-glass': i ? 'clear' : 'tinted', 'aria-pressed': String(!i), 'data-c': 'chip' }, name);
            chip.addEventListener('change', (e) => (chip.dataset.glass = e.detail.pressed ? 'tinted' : 'clear'));
            return chip;
          }),
        ),
        row(
          h('span', { class: 'badge success' }, h('span', { class: 'dot' }), 'Live'),
          h('span', { class: 'badge info', text: 'Draft' }),
          h('span', { class: 'badge danger', text: 'Failed' }),
          h('span', { class: 'badge mono', text: '128' }),
        ),
      ],
    },
    {
      family: 'actions', verb: 'Confirm', name: 'Slide to confirm',
      note: 'Drag the lens to the end and watch it bend the words. Let go early and it springs back. Enter also confirms.',
      build() {
        const slide = h('div', { class: 'slide', 'data-label': 'Slide to publish', 'data-done': 'Published' });
        ui.SlideConfirm(slide, { onConfirm: () => say('Wallpaper published') });
        return [stage(slide)];
      },
    },
    {
      family: 'actions', verb: 'Hold', name: 'Glass card and tonal card',
      note: 'Glass cards float over media only, with solid controls inside. Data lives on tonal cards.',
      build: () => [
        stage(
          h('article', { class: 'gcard', 'data-glass': 'card' },
            h('div', {}, h('p', { class: 'label-m', text: 'Now showing' }), h('h4', { class: 'title-m', style: 'margin:0', text: 'Your wallpaper' })),
            h('p', { class: 'body-m', text: 'Move the pointer across this card and its upper rim follows the light.' }),
            h('div', {}, h('button', { class: 'btn btn-sm btn-tonal', type: 'button', text: 'Open in studio', onclick: openStudio })),
          ),
        ),
        h('section', { class: 'tcard', 'data-plate': true }, h('h4', { class: 'title-s', style: 'margin:0', text: 'Exports this week' }), h('p', { class: 'mono muted', text: '14 files · 212 MB' })),
      ],
    },

    // ── Inputs and controls ─────────────────────────────────────────────────────────────────────
    {
      family: 'inputs', verb: 'Flip', name: 'Switch',
      note: 'Tap it or drag it. The lens knob stretches as it travels and bends the edge of its track.',
      build: () => [column(h('div', { class: 'stage-row', 'data-plate': true }, toggle('Paper grain', true), toggle('Soft shadows', false)))],
    },
    {
      family: 'inputs', verb: 'Tick', name: 'Checkbox',
      note: 'The mark draws itself, a lens blooms under a press, and a parent shows a mixed state.',
      build() {
        const parent = check('All sizes');
        const kids = [check('Phone', { child: true, checked: true }), check('Tablet', { child: true }), check('Desktop', { child: true, checked: true })];
        const box = h('div', { class: 'stage-row', 'data-plate': true, role: 'group', 'aria-label': 'Export sizes' }, parent, kids);
        const inputs = kids.map((k) => k.querySelector('input'));
        const top = parent.querySelector('input');
        const sync = () => {
          const n = inputs.filter((i) => i.checked).length;
          top.checked = n === inputs.length;
          top.indeterminate = n > 0 && n < inputs.length;
          parent.dataset.mixed = String(top.indeterminate);
        };
        top.addEventListener('change', () => {
          for (const i of inputs) i.checked = top.checked;
          sync();
        });
        for (const i of inputs) i.addEventListener('change', sync);
        queueMicrotask(sync);
        return [column(box)];
      },
    },
    {
      family: 'inputs', verb: 'Slide', name: 'Slider and counter',
      note: 'The thumb is a lens that leans with your drag. The stepper is two lenses close enough to melt together.',
      build: () => [
        column(
          h('div', { class: 'stage-row', 'data-plate': true, style: 'padding:14px 16px 10px' }, h('div', { class: 'slider', 'data-c': 'slider', 'data-label': 'Blur', 'data-min': '0', 'data-max': '100', 'data-value': '40', 'data-unit': '%' })),
          h('div', { class: 'counter', 'data-c': 'counter', 'data-label': 'Copies', 'data-min': '1', 'data-max': '9', 'data-value': '2', 'data-value-glass': 'clear' }),
        ),
      ],
    },
    {
      family: 'inputs', verb: 'Type', name: 'Text field',
      note: 'Type something and a droplet buds to erase it. Save an empty name to see the error.',
      build() {
        const el = h('div', { class: 'field', 'data-label': 'Wallpaper name', 'data-helper': 'Shown in your favorites', 'data-max': '24' });
        const field = ui.Field(el);
        const save = h('button', { class: 'btn btn-tonal', type: 'button', text: 'Save name' });
        save.addEventListener('click', () => (field.input.value.trim().length < 3 ? field.setError('Use at least 3 characters') : say('Name saved', field.input.value.trim())));
        return [column(h('div', { class: 'stage-row', 'data-plate': true, style: 'padding:16px 16px 12px' }, el)), row(save)];
      },
    },
    {
      family: 'inputs', verb: 'Search', name: 'Search pill',
      note: 'Focus the pill and scope droplets bud from it. Pick a pattern to jump to its card.',
      tall: true,
      build() {
        const el = h('div', { class: 'search', style: 'max-width:340px;align-self:flex-start;margin:0 auto' });
        queueMicrotask(() =>
          ui.Search(el, {
            placeholder: 'Search patterns',
            scopes: [{ id: 'all', label: 'All' }, { id: 'actions', label: 'Actions' }, { id: 'inputs', label: 'Inputs' }, { id: 'overlays', label: 'Overlays' }],
            provider(query, scope) {
              const q = query.toLowerCase();
              return cards.filter((c) => (scope === 'all' || c.family === scope) && `${c.verb} ${c.name}`.toLowerCase().includes(q)).slice(0, 5)
                .map((c) => ({ label: `${c.verb}: ${c.name}`, hint: String(c.n).padStart(2, '0'), icon: 'widgets', card: c }));
            },
            onSelect: ({ card }) => reveal(card),
          }),
        );
        return [h('div', { class: 'stage tall', 'data-plate': 'art', style: 'align-content:flex-start' }, el)];
      },
    },
    {
      family: 'inputs', verb: 'Roll', name: 'Reel picker',
      note: 'Flick a column. Values bend as they roll under the lens bar, and the one that lands there reads crisp above it.',
      tall: true,
      build() {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const years = [2025, 2026, 2027, 2028, 2029, 2030];
        const el = h('div', { class: 'reel', role: 'group', 'aria-label': 'Release date' });
        ui.Reel(el, {
          columns: [
            { label: 'Month', items: months, index: 9 },
            { label: 'Day', items: Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')), index: 14 },
            { label: 'Year', items: years.map(String), index: 1 },
          ],
          format: ([m, d, y]) => `${d + 1} ${months[m]} ${years[y]}`,
          onChange: ([m, , y], api) => api.limit(1, new Date(years[y], m + 1, 0).getDate()),
        });
        return [h('div', { class: 'stage tall', 'data-plate': 'art' }, el)];
      },
    },

    // ── Overlays and transitions ────────────────────────────────────────────────────────────────
    {
      family: 'overlays', verb: 'Choose', name: 'Select',
      note: 'The list stays joined to its trigger by a liquid neck that thins and parts as it opens.',
      build() {
        const el = h('div', { class: 'select', 'data-label': 'Aspect ratio', style: 'align-items:center' });
        ui.Select(el, {
          glassy: true,
          value: '16:9',
          options: ['16:9', '16:10', '21:9', '4:3', '1:1', '9:16'].map((r) => ({ id: r, label: { '16:9': 'Widescreen, 16:9', '16:10': 'Laptop, 16:10', '21:9': 'Ultrawide, 21:9', '4:3': 'Classic, 4:3', '1:1': 'Square, 1:1', '9:16': 'Portrait, 9:16' }[r] })),
        });
        el.querySelector('.select-label').dataset.glass = 'clear';
        el.querySelector('.select-label').style.cssText = 'padding:4px 12px;border-radius:999px';
        return [stage(el)];
      },
    },
    {
      family: 'overlays', verb: 'Command', name: 'Menu',
      note: 'Open the menu, or right-click the stage. Submenus open to the side; arrow keys move through.',
      build() {
        const items = () => [
          { id: 'Duplicated', label: 'Duplicate', icon: 'content_copy', shortcut: 'D' },
          { id: 'Renamed', label: 'Rename', icon: 'edit', shortcut: 'R' },
          { label: 'Move to', icon: 'drive_file_move', children: [{ id: 'Moved to Favorites', label: 'Favorites', icon: 'favorite' }, { id: 'Moved to Archive', label: 'Archive', icon: 'archive' }] },
          { separator: true },
          { id: 'Deleted', label: 'Delete wallpaper', icon: 'delete', danger: true },
        ];
        const pick = (it) => say(it.id);
        const btn = glassBtn('Actions', null, { 'aria-haspopup': 'menu' });
        btn.append(icon('expand_more'));
        btn.addEventListener('click', () => ui.openMenu({ anchor: btn, items: items(), label: 'Actions', onSelect: pick }));
        const el = stage(btn);
        el.tabIndex = -1;
        ui.contextMenu(el, items, pick, 'Actions');
        return [el];
      },
    },
    {
      family: 'overlays', verb: 'Unfold', name: 'Popover',
      note: 'Richer than a menu, lighter than a dialog. The page stays visible and bends beneath it.',
      build() {
        const btn = glassBtn('Share settings', 'share');
        ui.Popover(btn, {
          label: 'Share settings',
          placement: 'bottom-center',
          build(el, api) {
            let access = 'Only you';
            const line = h('p', { class: 'body-m muted' });
            const paint = () => (line.textContent = `${access} can open this wallpaper.`);
            const chips = ['Only you', 'Your team', 'Anyone with the link'].map((name) => h('button', { class: 'chip', type: 'button', role: 'radio', 'data-value': name, 'aria-checked': String(name === access), text: name }));
            const group = h('div', { class: 'popover-row', role: 'radiogroup', 'aria-label': 'Link access' }, chips);
            ui.Group(group);
            group.addEventListener('change', (e) => {
              access = e.detail.value;
              paint();
            });
            paint();
            el.append(h('h4', { class: 'title-m', style: 'margin:0', text: 'Link access' }), line, group,
              h('div', { class: 'popover-foot' }, h('button', { class: 'btn btn-sm btn-filled', type: 'button', text: 'Copy link', onclick: () => (api.close(), say('Link copied', access)) })));
          },
        });
        return [stage(btn)];
      },
    },
    {
      family: 'overlays', verb: 'Rise', name: 'Dialog',
      note: 'Actions sit at the trailing edge: the dismissal first, then a verb that says what happens.',
      build() {
        const btn = glassBtn('Delete draft', 'delete');
        btn.addEventListener('click', async () => {
          const ok = await ui.confirmDialog({ title: 'Delete “Autumn ridge”?', body: 'This permanently removes the draft and its saved versions.', confirm: 'Delete draft', danger: true });
          say(ok ? 'Draft deleted' : 'Draft kept');
        });
        return [stage(btn)];
      },
    },
    {
      family: 'overlays', verb: 'Expand', name: 'Accordion',
      note: 'The open tile parts from its neighbors and clears from tonal into card glass.',
      tall: true,
      build() {
        const faq = [
          ['What makes the glass real?', 'Each lens bends the live artwork behind it. Scroll this page and the image inside the rim moves with it.'],
          ['Why is most of the page not glass?', 'Tonal surfaces carry the structure. Glass is kept for what floats and what you touch.'],
          ['Does it keep drawing all the time?', 'No. When nothing moves, nothing is drawn. The badge at the top of this page shows it.'],
        ];
        const el = h('div', { class: 'accordion', 'data-c': 'accordion' },
          faq.map(([q, a], i) => {
            const pid = `faq-${i}`;
            return h('div', { class: 'acc-item', 'data-glass': 'card', 'data-tone-lock': true, 'data-tint-alpha': '1' },
              h('h3', {}, h('button', { class: 'acc-head', type: 'button', 'aria-expanded': String(i === 0), 'aria-controls': pid }, h('span', { text: q }), icon('expand_more'))),
              h('div', { class: 'acc-panel', id: pid, role: 'region', 'aria-label': q }, h('div', { class: 'body-m', text: a })),
            );
          }),
        );
        return [h('div', { class: 'stage tall', 'data-plate': 'art' }, el)];
      },
    },
    {
      family: 'overlays', verb: 'Arrive', name: 'Toast stack',
      note: 'Toasts stack and peek. Hover to fan them out and pause the timers, or swipe one away.',
      build() {
        let n = 0;
        const names = ['Autumn ridge', 'Blue ribbons', 'Quiet print', 'Night grid'];
        return [
          stage(
            glassBtn('Save draft', 'save', { onclick: () => ui.toast({ title: 'Draft saved', desc: names[n++ % names.length], action: { label: 'Undo', run: () => say('Save undone') } }) }),
            glassBtn('Fail upload', 'cloud_off', { onclick: () => ui.toast({ title: 'Upload failed', desc: 'Check your connection, then try again.', error: true, action: { label: 'Retry', run: () => say('Upload complete') } }) }),
          ),
        ];
      },
    },
    {
      family: 'overlays', verb: 'Browse', name: 'Carousel',
      note: 'Drag the slides. Their edges bend as they pass behind the glass controls, then snap.',
      build() {
        const sets = [['#0B57D0', '#7CACF8', '#F9AB00', '#E8F0FE', 'Bands'], ['#188038', '#6DD58C', '#E6F4EA', '#FBBC04', 'Contours'], ['#3B2FA8', '#A79BFF', '#F28B82', '#EEEAFF', 'Night grid'], ['#00897B', '#80CBC4', '#FF8A65', '#E0F2F1', 'Tide'], ['#D93025', '#F6AEA9', '#F9AB00', '#FCE8E6', 'Ember']];
        const el = h('div', { class: 'carousel', 'data-c': 'carousel', tabindex: '0', role: 'group', 'aria-roledescription': 'carousel', 'aria-label': 'Backdrop ideas' },
          h('div', { class: 'car-view', 'data-clip': true },
            h('div', { class: 'car-track' },
              sets.map(([c1, c2, c3, c4, name], i) =>
                h('div', { class: 'slide-card', 'data-plate': true, role: 'group', 'aria-roledescription': 'slide', 'aria-label': `${i + 1} of ${sets.length}: ${name}`, style: `--c1:${c1};--c2:${c2};--c3:${c3};--c4:${c4}` },
                  h('span', { class: 's1', 'data-plate': true }), h('span', { class: 's2', 'data-plate': true }), h('span', { class: 's3', 'data-plate': true }), h('b', { text: name })),
              ),
            ),
          ),
          h('button', { class: 'car-nav car-prev', type: 'button', 'data-glass': 'clear', 'aria-label': 'Previous slide' }, icon('chevron_left')),
          h('button', { class: 'car-nav car-next', type: 'button', 'data-glass': 'clear', 'aria-label': 'Next slide' }, icon('chevron_right')),
        );
        return [h('div', { class: 'stage', 'data-plate': true, style: '--plate:var(--sc);display:block;padding:16px' }, el)];
      },
    },
    {
      family: 'overlays', verb: 'Sweep', name: 'Page sweep',
      note: 'A four-color veil of liquid glass crosses the view, and the theme changes beneath it.',
      build: () => [stage(h('button', { class: 'btn', type: 'button', 'data-glass': 'tinted', onclick: toggleTheme }, icon('contrast'), 'Switch theme with a sweep'))],
    },
  ];

  patterns.forEach((p, i) => {
    const n = i + 1;
    const el = h('article', { class: 'card', 'data-plate': true, 'data-prune': true, id: `pattern-${n}`, tabindex: '-1', 'aria-label': `${p.verb}: ${p.name}` },
      h('header', { class: 'card-head' }, h('span', { class: 'card-n mono', text: String(n).padStart(2, '0') }), h('h3', { class: 'title-m', text: p.verb }), h('span', { class: 'body-s muted', text: p.name })),
      h('p', { class: 'card-note body-s muted', text: p.note }),
      p.build(),
    );
    document.getElementById(`family-${p.family}`).append(el);
    cards.push({ ...p, n, el });
  });
  ui.mount(document.getElementById('playground'));

  function showFamily(name) {
    for (const key of FAMILIES) document.getElementById(`family-${key}`).hidden = key !== name;
    glass?.wake(100);
  }
  function reveal(card) {
    families.select(card.family, { silent: true });
    showFamily(card.family);
    card.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    card.el.focus({ preventScroll: true });
    card.el.classList.remove('flash');
    requestAnimationFrame(() => card.el.classList.add('flash'));
  }
  document.getElementById('families').addEventListener('change', (e) => showFamily(e.detail.value));
}
