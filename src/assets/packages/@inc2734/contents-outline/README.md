# inc2734/contents-outline

## Get started

### Install
```shell
$ npm install --save-dev @inc2734/contents-outline
```

### Load scripts

```js
import ContentsOutline from '@inc2734/contents-outline';

new ContentsOutline(
  '.contents-outline-container',
  {
    headings : document.querySelectorAll('h2, h3, h4, h5, h6'), // Optional
    moveToBefore1stHeading: true, // Optional
    moveTo: document.querySelectorAll('entry-content'), // Optional
  }
);
```

```html
<div class="contents-outline-container">
  <div class="contents-outline"></div>
</div>
```

### Customize the current item

Pass `isCurrentHeadingCandidate(heading)` to control which outline headings are
eligible to be current. The callback receives each heading in the outline on every
update. Returning `false` keeps the heading's link in the outline and excludes it
from the current item calculation. If there are no candidates, the current item
is cleared. By default, all headings in the outline are eligible.

Call `refreshCurrent()` on the initialized instance to update the current item
immediately after changing the condition.

```js
const wrapper = document.querySelector('.contents-outline-container');
const excludedHeadings = new Set();
const outline = new ContentsOutline(
  wrapper,
  {
    isCurrentHeadingCandidate: (heading) => ! excludedHeadings.has(heading),
  }
);

excludedHeadings.add(document.querySelector('#section-heading'));
outline.refreshCurrent();
```

## License
MIT
