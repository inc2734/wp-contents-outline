export const wpContentsOutline = (wrapper) => {
  const post_class = wrapper.getAttribute('data-wpco-post-class');
  const post = document.querySelector(post_class);
  if (! post) {
    return;
  }

  const selectors = wrapper.getAttribute('data-wpco-selector').split(',').map((selector) => selector.trim()).filter(Boolean);
  const headings = wrapper.getAttribute('data-wpco-headings').split(',').map((heading) => heading.trim()).filter(Boolean);
  const moveToBefore1stHeading = 'true' === wrapper.getAttribute('data-wpco-move');
  const moveTo = moveToBefore1stHeading
    ? wrapper.getAttribute('data-wpco-move-to').split(',').map((moveTo) => moveTo.trim()).filter(Boolean)
    : [];

  const targetHeadings = [];
  selectors.forEach(
    (selector) => {
      headings.forEach(
        (heading) => {
          const ariaLevel = heading.match(/^h([1-6])$/i);
          const targetSelector = ariaLevel
            ? `${selector} > ${heading}, ${selector} > [role="heading"][aria-level="${ariaLevel[1]}"]`
            : `${selector} > ${heading}`;
          const list = post.querySelectorAll(targetSelector);
          if (1 > list.length) {
            return;
          }

          [].slice.call(list).forEach(
            (heading) => {
              targetHeadings.push(heading);
            }
          );
        }
      )
    }
  );
  if (1 > targetHeadings.length) {
    return;
  }

  const targetMoveTo = [];
  if (0 < moveTo.length) {
    moveTo.forEach(
      (selector) => {
        const m = post.querySelector(selector);
        if (!! m) {
          targetMoveTo.push(m);
        }
      }
    )
  }

  const tabPanelSelector = '.wp-block-tab-panel';
  const outline = new ContentsOutline(
    wrapper,
    {
      headings: targetHeadings,
      moveToBefore1stHeading: moveToBefore1stHeading,
      moveTo: targetMoveTo,
      isCurrentHeadingCandidate: (heading) => ! heading.closest(`${tabPanelSelector}[hidden]`),
    }
  );

  if (! outline.refreshCurrent) {
    return;
  }

  const tabPanels = new Set();
  targetHeadings.forEach((heading) => {
    let panel = heading.closest(tabPanelSelector);
    while (panel && ! tabPanels.has(panel)) {
      tabPanels.add(panel);
      panel = panel.parentElement?.closest(tabPanelSelector);
    }
  });
  if (0 === tabPanels.size) {
    return;
  }

  const tabObserver = new MutationObserver(() => {
    if (! wrapper.isConnected) {
      tabObserver.disconnect();
      return;
    }
    outline.refreshCurrent();
  });
  tabPanels.forEach((panel) => tabObserver.observe(panel, { attributeFilter: ['hidden'] }));
};
