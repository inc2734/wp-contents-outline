const newContentsOutlines = (targets, options) => {
  const cos = [];

  [].slice.call(targets).forEach(
    (target) => {
      const co = new ContentsOutline(target, options);
      if (!! co) {
        cos.push(co);
      }
    }
  );

  return cos;
};

const newContentsOutline = (target, options) => {
  if ('true' === target.getAttribute('data-initialized')) {
    return;
  }

  const co = target.querySelector('.contents-outline');
  if (! co) {
    return;
  }

  const newHeadings = Array.from(options.headings).filter(
    (heading) => {
      let element = heading;
      let isParentsDisplayNone = false;
      let isParentsVisibilityHidden = false;
      while (true) {
        if (! element.parentNode || ['#document', 'HTML', 'BODY'].includes(element.parentNode.nodeName)) {
          break;
        }
        isParentsDisplayNone = 'none' === window.getComputedStyle(element.parentNode).getPropertyValue('display');
        isParentsVisibilityHidden = 'hidden' === window.getComputedStyle(element.parentNode).getPropertyValue('visibility');
        if (isParentsDisplayNone || isParentsVisibilityHidden) {
          break;
        }
        element = element.parentNode;
      }

      return (
        'none' !== window.getComputedStyle(heading).getPropertyValue('display')
        && 'hidden' !== window.getComputedStyle(heading).getPropertyValue('visibility')
        && ! isParentsDisplayNone
        && ! isParentsVisibilityHidden
      );
    }
  );

  if (1 > newHeadings.length) {
    target.parentNode.removeChild(target);
    return;
  }

  newHeadings.sort((a, b) => {
    const aTop = a.getBoundingClientRect().top;
    const bTop = b.getBoundingClientRect().top;
    return aTop - bTop;
  });

  const search = (prefix, counter) => {
    const _target = document.getElementById(`${ prefix }${ counter }`);
    return !! _target ? search(prefix, counter + 1) : counter;
  };

  let bulk = 0;
  [].slice.call(newHeadings).forEach(
    (heading) => {
      if (heading.getAttribute('id')) {
        return;
      }

      const preCounter = bulk;
      const counter = search('co-index-', preCounter);
      heading.setAttribute('id', `co-index-${ counter }`);
      bulk = counter + 1;
    }
  );

  const getHeadingLevel = (heading) => {
    if (! heading) {
      return undefined;
    }

    const ariaLevel = heading.getAttribute('aria-level');
    if (
      'heading' === heading.getAttribute('role')
      && /^[1-6]$/.test(ariaLevel)
    ) {
      return parseInt(ariaLevel, 10);
    }

    return parseInt(heading.tagName.replace('H', ''), 10);
  };

  const itemByHeading = new Map();

  const createItem = (heading) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.textContent = heading.textContent.replace(/[\n\r]/g, '');
    a.setAttribute('href', `#${ encodeURI(heading.getAttribute('id')) }`);
    li.appendChild(a);
    itemByHeading.set(heading, li);
    return li;
  };

  const createTree = () => {
    return document.createElement('ol');
  };

  const getTarget = (obj, hierarchical) => {
    let propPath = '';
    for (let i = 0; i < hierarchical; i++) {
      propPath += `.lastElementChild.lastElementChild`;
    }
    propPath = propPath.slice(1);

    const arr = propPath.split('.');
    while (arr.length) {
      obj = obj[ arr.shift() ];
    }

    return obj;
  };

  const getReferenceElement = (_target, moveTo = []) => {
    let t;

    const has = [].slice.call(moveTo).some( ( w ) => {
      const match = _target.parentNode === w;
      if ( match ) {
        t = _target;
      }
      return match;
    } );

    if ( has ) {
      return t;
    }

    if (!! _target.parentNode) {
      return getReferenceElement(_target.parentNode, moveTo);
    }

    return _target;
  };

  const getRefinedTarget = (targetElement) => {
    let current = targetElement;

    while (true) {
      const parent = current.parentElement;
      if (!parent) break;

      const onlyChild = parent.children.length === 1;

      if (onlyChild) {
        current = parent;
      } else {
        break;
      }
    }

    return current;
  };

  const tree = document.createElement('ol');
  let beforeHeadingLevel = undefined;
  let hierarchical = 0;
  let isOverDigging = false;

  newHeadings.forEach((heading) => {
    const level = getHeadingLevel(heading);

    if (level < beforeHeadingLevel) {
      if (! isOverDigging) {
        hierarchical = hierarchical + level - beforeHeadingLevel;
      }
      hierarchical = hierarchical < 0 ? 0 : hierarchical;
      isOverDigging = false;
    } else if (level > beforeHeadingLevel) {
      if (1 < level - beforeHeadingLevel) {
        isOverDigging = true;
      }
      hierarchical ++;
    }

    if (0 === hierarchical) {
      tree.appendChild(createItem(heading));
    } else if (0 < hierarchical) {
      if ('OL' !== getTarget(tree, hierarchical).tagName) {
        getTarget(tree, hierarchical).parentElement.appendChild(createTree());
      }
      getTarget(tree, hierarchical).appendChild(createItem(heading));
    }

    beforeHeadingLevel = level;
  });

  if (true === options.moveToBefore1stHeading) {
    const firstHeading = newHeadings[0];
    const moveTo = options?.moveTo;
    const movingTarget = getRefinedTarget(target);
    if ( !! moveTo ) {
      const t = getReferenceElement(firstHeading, moveTo);
      t.parentNode.insertBefore(movingTarget, t);
    } else {
      firstHeading.parentNode.insertBefore(movingTarget, firstHeading);
    }
  }

  co.appendChild(tree);
  target.setAttribute('aria-hidden', 'false');
  target.setAttribute('data-initialized', 'true');

  let currentItem;
  let animationFrameId;

  const { isCurrentHeadingCandidate } = options;

  const getPixelValue = (value) => {
    const parsedValue = parseFloat(value);
    return Number.isFinite(parsedValue) ? parsedValue : 0;
  };

  const updateCurrent = () => {
    const candidates = 'function' === typeof isCurrentHeadingCandidate
      ? newHeadings.filter((heading) => false !== isCurrentHeadingCandidate(heading))
      : newHeadings;
    const htmlStyle = window.getComputedStyle(document.documentElement);
    const scrollPaddingTop = getPixelValue(
      htmlStyle.getPropertyValue('scroll-padding-top')
    );
    const currentPosition = scrollPaddingTop
      + (window.innerHeight - scrollPaddingTop) / 2;

    let currentHeading = candidates[0];
    for (let i = candidates.length - 1; 0 <= i; i--) {
      const heading = candidates[i];

      if (heading.getBoundingClientRect().top <= currentPosition + 1) {
        currentHeading = heading;
        break;
      }
    }

    const newCurrentItem = itemByHeading.get(currentHeading);
    if (currentItem === newCurrentItem) {
      return;
    }

    if (!! currentItem) {
      currentItem.removeAttribute('data-is-current');
    }
    if (!! newCurrentItem) {
      newCurrentItem.setAttribute('data-is-current', 'true');
    }
    currentItem = newCurrentItem;
  };

  const scheduleUpdateCurrent = () => {
    if ('undefined' !== typeof animationFrameId) {
      return;
    }

    animationFrameId = window.requestAnimationFrame(() => {
      animationFrameId = undefined;
      updateCurrent();
    });
  };

  window.addEventListener('scroll', scheduleUpdateCurrent, { passive: true });
  window.addEventListener('resize', scheduleUpdateCurrent);
  window.addEventListener('load', scheduleUpdateCurrent);
  window.addEventListener('pageshow', scheduleUpdateCurrent);

  if (!! document.fonts?.ready) {
    document.fonts.ready.then(scheduleUpdateCurrent);
  }

  scheduleUpdateCurrent();
  return updateCurrent;
};

export default function ContentsOutline(target, args = {}) {
  const defaultOptions = {
    headings: document.querySelectorAll('h2, h3, h4, h5, h6'),
    moveToBefore1stHeading: true,
    moveTo: undefined,
    isCurrentHeadingCandidate: undefined,
  };

  const options = {};
  for (const key in defaultOptions) {
    options[ key ] = 'undefined' !== typeof args[ key ]
      ? args[ key ]
      : defaultOptions[key];
  }

  let element;
  if ('string' === typeof target) {
    if (! target.match(/^#/)) {
      const coses = document.querySelectorAll(target);
      if (1 > coses.length) {
        return;
      }
      return newContentsOutlines(coses, options);
    }
    element = document.querySelector(target);
  } else if (true === target instanceof NodeList) {
    return newContentsOutlines(target, options);
  } else if (true === target instanceof HTMLElement) {
    element = target;
  }

  if (! element) {
    return;
  }

  const refreshCurrent = newContentsOutline(element, options);
  if (new.target && refreshCurrent) {
    this.refreshCurrent = refreshCurrent;
  }
}
