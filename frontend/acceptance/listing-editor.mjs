import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const photo = fileURLToPath(new URL("./fixtures/photo.png", import.meta.url));
const pdf = {
  name: "vehicle-credential.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.7\nSynthetic vehicle credential\n%%EOF"),
};
const button = (page, name) => page.getByRole("button", { name, exact: true });
const save = (page) => button(page, "Save listing draft").click();
const included = (page) =>
  page.locator('#listing-draft input[name="media_ids"]:checked');
async function selected(page) {
  return included(page).evaluateAll((nodes) => nodes.map((node) => node.value));
}

export async function chooseFiles(page, kind) {
  const upload = page.getByLabel("Upload file", { exact: true });
  // A private credential must never be accepted in the public gallery.
  if (kind === "vehicle") {
    await upload.setInputFiles(pdf);
    await page.getByRole("alert").filter({ hasText: "JPEG or PNG" }).waitFor();
  }
  if (kind !== "tour") {
    await upload.setInputFiles(photo);
    await page
      .getByText("Photo uploaded and selected for this draft.")
      .waitFor();
    assert.equal((await selected(page)).length, 1);
  } else {
    await page.getByRole("checkbox", { name: "Include photo" }).first().check();
  }
  if (kind === "property") {
    const original = (await selected(page))[0];
    await upload.setInputFiles(photo);
    await included(page).nth(1).waitFor();
    const choices = await selected(page);
    assert.notEqual(choices[0], choices[1]);
    // The uploaded file is first in the library but the chosen cover wins.
    const radio = page.getByRole("radio", { name: "Use as cover" });
    await radio.check();
    assert.notEqual(await radioValue(page), original);
    await page.locator('input[name="media_ids"]').first().uncheck();
    assert.equal(await radioValue(page), original);
    await page.locator('input[name="media_ids"]').first().check();
    assert.equal(await radioValue(page), original);
  }
  if (kind !== "vehicle") return null;
  await page.getByLabel("Upload vehicle credential (PDF)").setInputFiles(pdf);
  await page
    .getByText("Document uploaded and selected for this vehicle.")
    .waitFor();
  const id = await page
    .locator('select[name="credential_media_id"]')
    .inputValue();
  assert(id && !(await selected(page)).includes(id));
  assert.equal(
    await page
      .getByRole("link", { name: "Download selected PDF" })
      .getAttribute("href"),
    "/api/v1/media/" + id,
  );
  return id;
}
const radioValue = (page) =>
  page.locator('input[name="cover_id"]:checked').inputValue();

export async function checkDraft(page, kind, title, credential) {
  const preview = page.getByRole("complementary", {
    name: "Listing preview and navigation",
  });
  await preview.getByText(title, { exact: true }).waitFor();
  await preview
    .getByText(
      "PKR 1,500.00 / " +
        { property: "night", vehicle: "day", tour: "person" }[kind],
    )
    .waitFor();
  const cover = await radioValue(page);
  const photos = await selected(page);
  const ordered = [cover, ...photos.filter((id) => id !== cover)];
  assert.equal(
    await preview
      .getByRole("img", { name: "Selected cover" })
      .getAttribute("src"),
    "/api/v1/media/" + cover + "?variant=thumbnail",
  );
  if (kind === "property") {
    await button(page, "Add room type").click();
    await page.locator('[name="room_1_name"]:focus').waitFor();
    await page.locator('[name="room_1_name"]').fill("Spare");
    await button(page, "Remove room type 2").click();
    await page.locator('[name="room_0_name"]:focus').waitFor();
    assert.equal(
      await page.locator('[name="room_0_name"]').inputValue(),
      "Double room",
    );
  }
  if (kind === "tour") {
    const previous = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 780 });
    await page
      .getByRole("navigation", { name: "Listing sections" })
      .getByRole("link", { name: "Listing photos" })
      .click();
    await page.locator("#photos:focus").waitFor();
    await page.locator('main a[href="/manage"]').click();
    const guard = page.getByRole("dialog", { name: "Leave without saving?" });
    await guard.waitFor();
    await page.keyboard.press("Escape");
    await guard.waitFor({ state: "hidden" });
    await page.setViewportSize(previous);
  }
  const rate = page.locator('[name="rate"]');
  await rate.fill("1,500");
  await save(page);
  await page
    .locator("#draft-error:focus")
    .filter({ hasText: "Leave out commas" })
    .waitFor();
  await button(page, "Go to field").click();
  await page.locator('[name="rate"][aria-invalid=true]:focus').waitFor();
  assert.equal(await page.locator('[name="title"]').inputValue(), title);
  assert.equal(await radioValue(page), cover);
  await rate.fill("1500");
  await save(page);
  await page.waitForURL(/\/manage\/[^/]+$/);
  await page.getByRole("heading", { name: title, exact: true }).waitFor();
  assert.deepEqual(await selected(page), ordered);
  assert.equal(await radioValue(page), cover);
  if (credential)
    assert.equal(
      await page.locator('[name="credential_media_id"]').inputValue(),
      credential,
    );
  if (kind === "tour") await staleDraft(page, title);
}

async function staleDraft(page, title) {
  const other = await page.context().newPage();
  other.setDefaultTimeout(10000);
  try {
    await other.goto(page.url());
    const localTitle = "Changes in my other tab";
    await other.locator('[name="title"]').fill(localTitle);
    assert(await button(other, "Submit for review").isDisabled());
    await page.locator('[name="amenities"]').fill("Guide");
    await save(page);
    await page
      .getByText(/Revision 2/)
      .first()
      .waitFor();
    await save(other);
    await other
      .locator("#draft-error:focus")
      .filter({ hasText: "listing changed" })
      .waitFor();
    assert.equal(
      await other.locator('[name="title"]').inputValue(),
      localTitle,
    );
    assert.equal(
      await other.locator('#listing-draft [name="revision"]').inputValue(),
      "1",
    );
    const compare = other.getByRole("link", {
      name: "Open the saved version in a new tab",
    });
    assert.equal(await compare.getAttribute("target"), "_blank");
    assert.equal(
      await compare.getAttribute("href"),
      new URL(page.url()).pathname,
    );
    await other.locator('main a[href="/manage"]').click();
    await button(other, "Discard changes").click();
    await other.waitForURL(/\/manage$/);
    await page.reload();
    assert.equal(await page.locator('[name="title"]').inputValue(), title);
    assert.equal(
      await page.locator('[name="amenities"]').inputValue(),
      "Guide",
    );
    await page.getByText("Archive listing", { exact: true }).click();
    await button(page, "Confirm archive").waitFor();
    await page.getByText("Archive listing", { exact: true }).click();
  } finally {
    await other.close();
  }
}

export async function checkOlderFiles(page, credential) {
  const photoId = await radioValue(page);
  const uploaded = await page.request.get(
    new URL("/api/v1/media/uploads", page.url()).href,
  );
  assert.equal(uploaded.status(), 200);
  const { data: items } = await uploaded.json();
  assert.equal(items.length, 200);
  assert(items.every(({ id }) => id !== photoId && id !== credential));
  await page.reload();
  await page.locator('[name="amenities"]').fill("Air conditioning");
  await save(page);
  await page
    .getByText(/Revision 2/)
    .first()
    .waitFor();
  await page.reload();
  assert.deepEqual(await selected(page), [photoId]);
  assert.equal(await radioValue(page), photoId);
  assert.equal(
    await page.locator('[name="credential_media_id"]').inputValue(),
    credential,
  );
  assert.equal(
    await page.locator('[name="amenities"]').inputValue(),
    "Air conditioning",
  );
}
