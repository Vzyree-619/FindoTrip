import assert from "node:assert/strict";

export async function checkBrowserPersonas({
  origin,
  customer,
  guide,
  administrator,
  applicants,
}) {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome-stable",
  });
  const signIn = async (identity) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(origin + "/login");
    await page.getByLabel("Email", { exact: true }).fill(identity.email);
    await page.getByLabel("Password", { exact: true }).fill(identity.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(origin + "/account");
    await page
      .getByRole("heading", { name: "Welcome, " + identity.name })
      .waitFor();
    return page;
  };
  const account = async (page) => {
    const response = await page.request.get(origin + "/api/v1/me");
    assert.equal(response.status(), 200);
    return (await response.json()).data;
  };
  try {
    const customerPage = await signIn(customer);
    const guidePage = await signIn(guide);
    const adminPage = await signIn(administrator);
    assert.deepEqual((await account(customerPage)).capabilities, []);
    assert.deepEqual((await account(guidePage)).capabilities, ["tour_guide"]);
    assert.equal((await account(adminPage)).is_admin, true);
    assert.equal((await customerPage.goto(origin + "/admin")).status(), 403);
    assert.equal((await guidePage.goto(origin + "/manage")).status(), 200);

    for (const applicant of applicants) {
      const applicantPage = await signIn(applicant);
      await applicantPage
        .getByRole("link", { name: "Become a provider" })
        .click();
      await applicantPage.waitForURL(origin + "/providers");
      const section = applicantPage.locator("section").filter({
        has: applicantPage.getByRole("heading", {
          name: applicant.capability.replaceAll("_", " "),
          exact: true,
        }),
      });
      await section.getByLabel("Legal name").fill(applicant.name);
      await section
        .getByLabel("Business / trading name")
        .fill(applicant.business);
      await section.getByLabel("Phone").fill("+92 333 1234567");
      await section
        .getByLabel("Business address")
        .fill("Acceptance address, Gilgit");
      await section.getByRole("button", { name: "Submit for review" }).click();
      await section.getByText("submitted", { exact: true }).first().waitFor();

      await adminPage.goto(origin + "/admin");
      const review = adminPage.locator("section").filter({
        has: adminPage.getByRole("heading", {
          name: applicant.business,
          exact: true,
        }),
      });
      await review.getByRole("combobox").selectOption("approved");
      await review
        .getByLabel("Reason for this decision")
        .fill("Verified in browser acceptance");
      await review.getByRole("button", { name: "Record decision" }).click();
      await adminPage
        .getByText("Decision recorded", { exact: false })
        .first()
        .waitFor();

      await applicantPage.reload();
      await section.getByText("approved", { exact: true }).first().waitFor();
      assert.deepEqual((await account(applicantPage)).capabilities, [
        applicant.capability,
      ]);
      assert.equal(
        (await applicantPage.goto(origin + "/manage")).status(),
        200,
      );
    }

    assert.equal((await account(customerPage)).email, customer.email);
    assert.equal((await account(guidePage)).email, guide.email);
    assert.equal((await account(adminPage)).email, administrator.email);
  } finally {
    await browser.close();
  }
}
