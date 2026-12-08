import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

export async function checkBrowserPersonas({
  origin,
  customer,
  guide,
  administrator,
  applicants,
  tour,
  endService,
  reconcileOffline,
  measureInventory,
}) {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome-stable",
  });
  const browserErrors = [];
  const signIn = async (identity) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const route = () => new URL(page.url()).pathname;
    page.on("pageerror", (error) =>
      browserErrors.push({
        route: route(),
        event: "pageerror",
        message: error.message,
        stack: error.stack?.split("\n").slice(1, 5),
      }),
    );
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        /hydrat|server html|did not match|minified react error/i.test(
          message.text(),
        )
      )
        browserErrors.push({
          route: route(),
          event: "console",
          message: message.text(),
          source: message.location(),
        });
    });
    page.setDefaultTimeout(10_000);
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
    assert.equal((await customerPage.goto(origin + "/tickets")).status(), 200);
    const ticketForm = customerPage.locator("form").filter({
      has: customerPage.getByRole("button", { name: "Open ticket" }),
    });
    await ticketForm.getByLabel("Subject").fill("   ");
    await ticketForm.getByLabel("How can we help?").fill("Browser validation");
    await ticketForm.getByRole("button", { name: "Open ticket" }).click();
    await customerPage
      .locator('[role="alert"]:focus')
      .filter({ hasText: "Check the fields and try again." })
      .waitFor();

    const originalViewport = adminPage.viewportSize();
    await adminPage.setViewportSize({ width: 320, height: 720 });
    assert.equal(
      (await adminPage.goto(origin + "/admin/promotions")).status(),
      200,
    );
    await adminPage.keyboard.press("Tab");
    assert.equal(
      await adminPage.locator(":focus").textContent(),
      "Skip to content",
    );
    await adminPage.keyboard.press("Enter");
    assert.equal(await adminPage.locator(":focus").getAttribute("id"), "main");
    await adminPage.keyboard.press("Tab");
    assert.match(
      await adminPage.locator(":focus").textContent(),
      /Administration menu/,
    );
    await adminPage.keyboard.press("Enter");
    await adminPage.keyboard.press("Tab");
    assert.equal(
      await adminPage.locator(":focus").getAttribute("href"),
      "/admin",
    );
    assert(
      await adminPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await adminPage.emulateMedia({ reducedMotion: "reduce" });
    assert(
      await adminPage.evaluate(
        () =>
          matchMedia("(prefers-reduced-motion: reduce)").matches &&
          document
            .getAnimations()
            .every((animation) => animation.playState !== "running"),
      ),
    );
    const create = adminPage.locator("form").filter({
      has: adminPage.getByRole("button", { name: "Create promotion" }),
    });
    for (const [name, value] of Object.entries({
      code: "BAD_CODE",
      discount: "10",
      starts_at: "2030-01-01T09:00",
      ends_at: "2030-01-02T09:00",
      total_limit: "5",
    }))
      await create.locator(`[name="${name}"]`).fill(value);
    await create.getByRole("button", { name: "Create promotion" }).click();
    await adminPage
      .locator('[role="alert"]:focus')
      .filter({ hasText: /Enter a code with 3–32/ })
      .waitFor();
    const menu = adminPage.locator('nav[aria-label="Administration"] details');
    if ((await menu.getAttribute("open")) === null)
      await menu.locator("summary").press("Enter");
    await adminPage.locator('details[open] a[href="/admin"]').focus();
    await adminPage.keyboard.press("Escape");
    assert.match(
      await adminPage.locator(":focus").textContent(),
      /Administration menu/,
    );
    assert.equal(
      await adminPage
        .locator('nav[aria-label="Administration"] details')
        .getAttribute("open"),
      null,
    );
    assert.equal(
      (await adminPage.goto(origin + "/admin/reports")).status(),
      200,
    );
    await adminPage.getByLabel("Start date").fill("2021-01-03");
    await adminPage.getByLabel("End date (exclusive)").fill("2021-01-01");
    await adminPage.getByRole("button", { name: "Run report" }).click();
    await adminPage
      .locator('[role="alert"]:focus')
      .filter({ hasText: "Choose a date range of 1 to 93 days." })
      .waitFor();
    assert.equal(
      (await adminPage.goto(origin + "/admin/settings")).status(),
      200,
    );
    const durationForm = adminPage.locator("form").filter({
      has: adminPage.getByRole("button", { name: "Save hold duration" }),
    });
    await durationForm.getByLabel("Reason for change").fill("   ");
    await durationForm
      .getByRole("button", { name: "Save hold duration" })
      .click();
    await adminPage
      .locator('[role="alert"]:focus')
      .filter({ hasText: "Check the setting and reason, then try again." })
      .waitFor();
    assert.equal(
      (await adminPage.goto(origin + "/admin/support-automation")).status(),
      200,
    );
    const policyForm = adminPage.locator("form").filter({
      has: adminPage.getByRole("button", { name: "Publish policy version" }),
    });
    await policyForm.getByLabel("Weekday opening time in PKT").fill("09:00");
    await policyForm.getByLabel("Weekday closing time in PKT").fill("09:30");
    await policyForm
      .getByLabel("First-response target in business minutes")
      .fill("60");
    await policyForm
      .getByLabel("Publication reason")
      .fill("Browser validation");
    await policyForm
      .getByRole("button", { name: "Publish policy version" })
      .click();
    await adminPage
      .locator('[role="alert"]:focus')
      .filter({
        hasText: "Check the hours, response target, and activation time.",
      })
      .waitFor();
    await adminPage.emulateMedia({ reducedMotion: null });
    await adminPage.setViewportSize(originalViewport);

    const cases = [];
    const providers = [
      { page: guidePage, kind: "tour", title: "Browser valley tour" },
    ];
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
      providers.push(
        applicant.capability === "property_owner"
          ? {
              page: applicantPage,
              kind: "property",
              title: "Browser guest house",
            }
          : {
              page: applicantPage,
              kind: "vehicle",
              title: "Browser rental car",
            },
      );
    }

    for (const { page: applicantPage, kind, title } of providers) {
      await applicantPage.getByRole("link", { name: "New " + kind }).click();
      if (kind !== "tour") {
        await applicantPage
          .getByLabel("Upload file")
          .setInputFiles(
            fileURLToPath(new URL("./fixtures/photo.png", import.meta.url)),
          );
      }
      const editor = applicantPage.locator("form").filter({
        has: applicantPage.getByRole("button", {
          name: "Save listing draft",
        }),
      });
      const photo = editor
        .getByRole("checkbox", { name: "Include photo" })
        .first();
      await photo.waitFor();
      let credential = null;
      if (kind === "vehicle") {
        await applicantPage.getByLabel("Upload file").setInputFiles({
          name: "vehicle-credential.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.7\nSynthetic vehicle credential\n%%EOF"),
        });
        const field = editor.locator('select[name="credential_media_id"]');
        const option = field.locator('option:not([value=""])');
        await option.first().waitFor({ state: "attached" });
        credential = await option.first().getAttribute("value");
        await field.selectOption(credential);
      }
      const fields =
        kind === "property"
          ? {
              property_type: "Guest house",
              address: "Fixture address in Gilgit",
              cancellation_policy: "Cancel before the stay begins.",
              house_rules: "Quiet after ten.",
              room_0_name: "Double room",
              room_0_beds: "One double bed",
              room_0_rate: "1500",
            }
          : kind === "vehicle"
            ? {
                make: "Fixture",
                model: "City car",
                year: "2024",
                seats: "4",
                driver_policy: "A named driver is required.",
                insurance_policy: "Fixture insurance policy.",
                license_requirement: "A valid licence is required.",
              }
            : {
                duration_minutes: "120",
                capacity: "6",
                languages: "English",
                itinerary: "Meet your guide\nWalk through the valley",
                requirements: "Bring walking shoes.",
                meeting_point: "Fixture meeting point in Gilgit",
              };
      for (const [field, value] of Object.entries({
        title,
        description: "A listing for browser acceptance.",
        city: "Gilgit",
        rate: "1500",
        ...fields,
      })) {
        await editor.locator(`[name="${field}"]`).fill(value);
      }
      await photo.check();
      await editor.getByRole("button", { name: "Save listing draft" }).click();
      await applicantPage.waitForURL(/\/manage\/[^/]+$/);
      const editUrl = applicantPage.url();
      const listingId = new URL(editUrl).pathname.split("/").pop();
      await applicantPage
        .getByRole("button", { name: "submit", exact: true })
        .click();
      await applicantPage.getByText(/Status: submitted/).waitFor();

      await adminPage.goto(origin + "/listing-review");
      const listingReview = adminPage.locator("section").filter({
        has: adminPage
          .getByRole("heading", { name: title, exact: true })
          .first(),
      });
      await listingReview
        .getByLabel("Reason for change")
        .fill("Browser listing approved");
      await listingReview
        .getByRole("button", { name: "approved", exact: true })
        .click();
      await listingReview
        .getByText(new RegExp(kind + ".*approved.*Revision"))
        .first()
        .waitFor();
      await applicantPage.goto(editUrl);
      await applicantPage
        .getByRole("button", { name: "publish", exact: true })
        .click();
      await applicantPage.getByText(/Status: approved.*Published/).waitFor();

      await applicantPage.goto(origin + "/inventory/" + listingId);
      let { start, end } = tour;
      let resourceId = listingId;
      if (kind === "property") {
        start = start.slice(0, 10);
        end = new Date(Date.parse(start) + 2 * 86400000)
          .toISOString()
          .slice(0, 10);
        resourceId = await applicantPage
          .locator('select[name="day_resource"]')
          .inputValue();
        await applicantPage.getByLabel("First night").fill(start);
        await applicantPage.getByLabel("End date (excluded)").fill(end);
        await applicantPage.getByLabel("Total rooms for each night").fill("2");
      } else if (kind === "vehicle") {
        const url = origin + "/api/v1/media/" + credential;
        const staffDocument = await adminPage.request.get(url);
        assert.equal(staffDocument.status(), 200);
        assert.match(
          staffDocument.headers()["content-type"],
          /^application\/pdf/,
        );
        assert.equal((await customerPage.request.get(url)).status(), 404);
      }
      if (kind === "tour") {
        const date = new Date(Date.parse(tour.start) + 7 * 86400000)
          .toISOString()
          .slice(0, 10);
        start = date + tour.start.slice(10);
        end = date + tour.end.slice(10);
        await applicantPage
          .getByRole("button", { name: "Add departure" })
          .click();
        await applicantPage
          .getByLabel("Starts at (include timezone offset)")
          .fill(start);
        await applicantPage
          .getByLabel("Ends at (include timezone offset)")
          .fill(end);
        resourceId = await applicantPage
          .locator('[name="departure_0_id"]')
          .inputValue();
      }
      await applicantPage
        .getByRole("button", { name: "Save inventory and pricing" })
        .click();
      await applicantPage.getByText(/Version 1\. Changes are atomic/).waitFor();
      if (measureInventory && kind !== "tour") {
        await measureInventory(kind, listingId, {
          resource_id: resourceId,
          start,
          end,
          quantity: 1,
        });
      }
      cases.push({
        kind,
        listingId,
        resource_id: resourceId,
        start,
        end,
        quantity: 1,
        providerPage: applicantPage,
        contactLabel: {
          property: "Lead guest name",
          vehicle: "Driver name",
          tour: "Group leader name",
        }[kind],
        editUrl,
      });
    }

    const apply = async (page, command, status) => {
      await page.locator('select[name="action"]').selectOption(command);
      await page.getByRole("button", { name: "Apply action" }).click();
      await page
        .locator("strong")
        .filter({ hasText: new RegExp(`^${status}$`) })
        .waitFor();
    };
    const book = async (scenario) => {
      await customerPage.goto(origin + "/availability/" + scenario.listingId);
      const quoteButton = customerPage.getByRole("button", {
        name: /Create five-minute quote/,
      });
      const quoteForm = customerPage
        .locator("form")
        .filter({ has: quoteButton });
      await customerPage
        .getByLabel("Choose resource")
        .selectOption(scenario.resource_id);
      assert.equal(
        await quoteForm.locator('[name="resource_id"]').inputValue(),
        scenario.resource_id,
      );
      await quoteForm.locator('[name="start"]').fill(scenario.start);
      await quoteForm.locator('[name="end"]').fill(scenario.end);
      await quoteForm
        .locator('[name="quantity"]')
        .fill(String(scenario.quantity));
      await quoteButton.click();
      await customerPage.waitForURL("**/quotes/*");
      await customerPage
        .getByRole("link", { name: "Continue to checkout" })
        .click();
      if (scenario.kind === "vehicle") {
        await customerPage
          .getByText("Fixture insurance policy.", { exact: false })
          .waitFor();
        await customerPage
          .getByText("A valid licence is required.", { exact: false })
          .waitFor();
      }
      if (scenario.kind === "vehicle") {
        await customerPage.getByLabel(scenario.contactLabel).fill(" ");
        await customerPage
          .getByRole("button", { name: "Hold availability" })
          .click();
        await customerPage
          .locator('[role="alert"]:focus')
          .filter({
            hasText:
              "Check the dates, names, quantities, and any required reason.",
          })
          .waitFor();
      }
      await customerPage.getByLabel(scenario.contactLabel).fill(customer.name);
      await customerPage
        .getByRole("button", { name: "Hold availability" })
        .click();
      await customerPage.waitForURL("**/bookings/*");
      const bookingUrl = customerPage.url();

      await apply(customerPage, "submit", "requested");
      assert.equal(
        (await scenario.providerPage.goto(bookingUrl)).status(),
        200,
      );
      await apply(scenario.providerPage, "accept", "confirmed");
      return bookingUrl;
    };
    for (const scenario of cases) {
      const bookingUrl = await book(scenario);
      await customerPage.reload();
      await customerPage.getByRole("link", { name: "Booking voucher" }).click();
      await customerPage
        .getByText("Confirmation reference", { exact: false })
        .first()
        .waitFor();
      const paymentUrl = bookingUrl + "/payment";
      const bookingApi = bookingUrl.replace(origin, origin + "/api/v1");
      const booking = await (await customerPage.request.get(bookingApi)).json();
      const total = booking.data.snapshot.total_minor;
      await customerPage.goto(paymentUrl);
      if (scenario.kind === "vehicle") {
        await customerPage.getByLabel("Offline payment reference").fill(" ");
        await customerPage
          .getByRole("button", { name: "Submit offline reference" })
          .click();
        await customerPage
          .locator('[role="alert"]:focus')
          .filter({
            hasText: "Check the amount, reference, and required fields.",
          })
          .waitFor();
      }
      await customerPage
        .getByLabel("Offline payment reference")
        .fill("Browser receipt");
      await customerPage
        .getByRole("button", { name: "Submit offline reference" })
        .click();
      await customerPage
        .getByText("Reference Browser receipt", { exact: true })
        .waitFor();
      await scenario.providerPage.goto(bookingUrl);
      await scenario.providerPage
        .locator('select[name="action"]')
        .selectOption("report_offline_payment");
      await scenario.providerPage
        .locator('input[name="reason"]')
        .fill("Browser receipt verified");
      await scenario.providerPage
        .getByRole("button", { name: "Apply action" })
        .click();
      await scenario.providerPage
        .getByText("Provider reported receiving payment offline")
        .waitFor();
      const paid = await (
        await customerPage.request.get(bookingApi + "/payment")
      ).json();
      assert.equal(paid.data.payment.state, "offline_confirmed");
      assert.equal(paid.data.payment.gross_minor, total);

      await customerPage.goto(bookingUrl);
      await apply(customerPage, "cancel", "cancelled");
      await customerPage.getByText(/Refund entitlement/).waitFor();
      await adminPage.goto(paymentUrl);
      const minor = BigInt(total);
      await adminPage
        .getByLabel("Amount in PKR")
        .fill(`${minor / 100n}.${(minor % 100n).toString().padStart(2, "0")}`);
      await adminPage
        .getByLabel("Reason", { exact: true })
        .fill("Browser cancellation refund");
      await adminPage.getByRole("button", { name: "Request refund" }).click();
      const refundReference =
        "Browser refund " + new URL(bookingUrl).pathname.split("/").pop();
      await adminPage
        .getByLabel("External refund reference")
        .fill(refundReference);
      await adminPage
        .getByRole("button", { name: "Record offline refund" })
        .click();
      await adminPage
        .getByText("Reference " + refundReference, { exact: true })
        .waitFor();
      const refunded = await (
        await customerPage.request.get(bookingApi + "/payment")
      ).json();
      assert.equal(refunded.data.refunds.length, 1);
      assert.equal(refunded.data.refunds[0].state, "succeeded");
      assert.equal(refunded.data.refunds[0].amount_minor, total);
      reconcileOffline(
        new URL(bookingUrl).pathname.split("/").pop(),
        total,
        refundReference,
      );
      const completedUrl = await book(scenario);
      const completedId = new URL(completedUrl).pathname.split("/").pop();
      endService(completedId);
      await scenario.providerPage.reload();
      await apply(scenario.providerPage, "complete", "completed");
      await customerPage.goto(origin + "/workspace");
      const review = customerPage.locator("details").filter({
        has: customerPage.locator(
          `input[name="booking"][value="${completedId}"]`,
        ),
      });
      await review.locator("summary").click();
      for (const name of ["quality", "communication", "value_score"])
        await review.locator(`select[name="${name}"]`).selectOption("5");
      const reviewBody =
        "Great service from the browser fixture " + completedId;
      await review.getByLabel("Review", { exact: true }).fill(reviewBody);
      await review.getByRole("button", { name: "Publish review" }).click();
      await customerPage
        .getByText(reviewBody, { exact: true })
        .first()
        .waitFor();
      await customerPage.goto(
        origin + "/listings/" + scenario.listingId + "/reviews",
      );
      await customerPage.getByText(reviewBody, { exact: true }).waitFor();
      if (scenario.editUrl) {
        await scenario.providerPage.goto(scenario.editUrl);
        await scenario.providerPage
          .getByRole("button", { name: "unpublish", exact: true })
          .click();
        await scenario.providerPage
          .getByText(/Status: approved.*Not public/)
          .waitFor();
      }
    }

    await customerPage.goto(origin + "/account", { waitUntil: "networkidle" });
    const documentEpoch = await customerPage.evaluate(
      () => performance.timeOrigin,
    );
    for (const [text, path] of [
      ["Favorites, reviews, and privacy settings", "/workspace"],
      ["Bookings and vouchers", "/bookings"],
    ]) {
      await customerPage.getByRole("link", { name: text }).click();
      await customerPage.waitForURL(origin + path);
      assert.equal(
        await customerPage.evaluate(() => performance.timeOrigin),
        documentEpoch,
      );
    }
    assert.deepEqual(browserErrors, []);
    assert.equal((await account(customerPage)).email, customer.email);
    assert.equal((await account(guidePage)).email, guide.email);
    assert.equal((await account(adminPage)).email, administrator.email);
  } finally {
    await browser.close();
  }
}
