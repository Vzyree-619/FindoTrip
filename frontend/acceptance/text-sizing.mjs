// Apply spacing and text-only enlargement to the existing document, after
// the baseline and axe checks. No runtime code or provider calls are added.
export async function inspectTextSizing(page, width) {
  const spacing = width === 320;
  if (spacing) {
    await page.addStyleTag({
      content: `* { line-height: 1.5 !important; letter-spacing: .12em !important;
                  word-spacing: .16em !important; }
                 p { margin-block-end: 2em !important; }`,
    });
  } else {
    await page.evaluate(() => {
      // Snapshot first so a child's computed size is never doubled twice.
      const elements = [
        ...document.body.querySelectorAll("*"),
        document.body,
      ].filter((el) => el instanceof HTMLElement);
      const sizes = elements.map((el) => {
        const style = getComputedStyle(el);
        return [el, parseFloat(style.fontSize), parseFloat(style.lineHeight)];
      });
      for (const [el, font, line] of sizes) {
        el.style.setProperty("font-size", font * 2 + "px", "important");
        if (line)
          el.style.setProperty("line-height", line * 2 + "px", "important");
      }
    });
  }
  const issues = await page.evaluate(() => {
    const blocked = new Set();
    if (document.documentElement.scrollWidth > innerWidth)
      blocked.add("document");
    // Tables and long code blocks can have their own scroll container.
    // Check the actual controls and headings inside and outside those areas.
    for (const el of document.querySelectorAll(
      "a, button, summary, h1, h2, h3, dt, dd, .rail-group p, .desk-user bdi",
    )) {
      if (
        el.clientWidth < 8 ||
        el.closest('.sr-only, [hidden], [aria-hidden="true"]')
      )
        continue;
      const style = getComputedStyle(el);
      const overflow =
        el.scrollWidth > el.clientWidth + 2 &&
        !["auto", "scroll"].includes(style.overflowX);
      const clipped =
        el.scrollHeight > el.clientHeight + 3 &&
        ["clip", "hidden"].includes(style.overflowY);
      if (overflow || clipped)
        blocked.add(
          el.tagName.toLowerCase() +
            (el.classList.length ? "." + el.classList[0] : ""),
        );
    }
    return [...blocked];
  });
  return issues.map((selector) => ({
    issue: spacing ? "text spacing" : "double text size",
    selector,
  }));
}
