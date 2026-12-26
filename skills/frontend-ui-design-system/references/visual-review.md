# Review the screenshots

The scripts handle what can be computed. The points below need your eyes. Look at `sheet-*-light.png` first, then the dark one. If there are markings, open the matching `*-marked.png` to find the spot.

## Order

1. **Squint.** With the details gone, is the most important thing on the page what you see first? If several blocks weigh the same, there is no hierarchy.
2. **Look at the groups.** Without reading, can you tell what belongs together? Gaps within a group should be clearly smaller than gaps between groups, at most half.
3. **Follow the left edges.** From top to bottom, text, headings and cards should share one or two lines. Each extra line needs a reason.
4. **Compare density.** Is one block cramped while the one beside it is empty? Is there a large gap on the right of a wide screen?
5. **Check that each width has its own arrangement.** A tablet isn't a squeezed desktop, and a phone isn't one long stack of cards. Is the main action visible on the first phone screen?
6. **Read the text and check the numbers.** The same number must agree in headings, charts and tables. Does the heading state the content or a slogan? Does each button say what will happen? Does a single word or character wrap onto a line of its own?
7. **Check dark mode.** Can you tell the layers apart? Are there glaring white blocks or washed-out text?

## Common problems

| What you see | Likely cause | Fix |
|---|---|---|
| Everything is emphasized, so nothing is | Too much primary color, bold or large text | Keep one strongest point and lower the rest to `body` and `on-surface-muted` |
| A row of equal cards with no focus | Arranged by component, not by question | Give the key item double width or a chart, and merge the rest into one line of text |
| It looks scattered | All gaps are equal | 8–12 within groups, 32 or more between them |
| It looks messy | Too many left edges, mixed alignment | Align everything left and number columns right |
| Empty space at the bottom of a card | Cards in the row hold very different amounts | Move content between them, or use unequal widths and heights |
| Chart labels run together | Too many ticks | Use fewer ticks. On narrow screens, label only the ends and extremes |
| Too long on a phone | Desktop content copied as is | Collapse secondary content, turn tables into lists and merge metrics into one line |
| Green "OK" labels everywhere | The normal state is emphasized | Use plain text for normal and color only for exceptions |
| Chart text sits on a line | Fixed label position | Move it to a side with no data. The scripts compare only text with text, so check lines yourself |
| So many borders that it looks like tables in tables | Grouping with lines | Remove the lines first, then separate with spacing and background |
| Fields as wide as the screen | Controls stretch with the container | Limit forms to 480–560px, and short fields (age, date) to less |
| Lines of text are too long | Paragraphs fill the screen | Use `reading`, with up to 80 characters per line, or 45 in Chinese, Japanese or Korean |

## Stress test with content

Before you deliver, change the content and render at least once more: the longest name, the largest number, no data, one error. Real data is always longer than the design.

## When to stop

Stop when there are no errors and the seven steps above turn up nothing to change. Further tweaking is usually just a change of taste.
