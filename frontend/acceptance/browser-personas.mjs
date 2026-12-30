import { openWaitingRequest } from "./request-reports.mjs";
import assert from "node:assert/strict";
import { checkAuditHistory } from "./audit.mjs";
import { chooseFiles, checkDraft, checkOlderFiles } from "./listing-editor.mjs";
import { pakistanInput } from "../app/lib/local-time.ts";

export async function checkBrowserPersonas({
  origin,
  customer,
  guide,
  administrator,
  applicants,
  tour,
  endService,
  reconcileOffline,
  fillUploadHistory,
  measureInventory,
  measureChats,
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
    const visitor = await browser.newPage({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 820 },
    });
    for (const path of ["/admin/reviews", "/manage/reviews"]) {
      assert.equal((await visitor.goto(origin + path)).status(), 401);
      assert.equal((await customerPage.goto(origin + path)).status(), 403);
    }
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
    if (process.env.FINDOTRIP_HYDRATION_LOAD === "1") {
      // Dispatch real discrete input while the router is decoding streamed SSR
      // state. Waiting for a post-hydration marker would miss this regression.
      const cdp = await adminPage.context().newCDPSession(adminPage);
      await adminPage.setViewportSize({ width: 320, height: 720 });
      try {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        for (let i = 0; i < 12; i++) {
          assert.equal(
            (
              await adminPage.goto(origin + "/admin/promotions", {
                waitUntil: "load",
              })
            ).status(),
            200,
          );
          await adminPage.keyboard.press("Tab");
          await adminPage.keyboard.press("Enter");
          assert.equal(
            await adminPage.locator(":focus").getAttribute("id"),
            "main",
          );
          await adminPage.keyboard.press("Tab");
          assert.equal(
            await adminPage.locator(":focus").getAttribute("name"),
            "code",
          );
        }
      } finally {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        await cdp.detach();
      }
    }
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
    // The shared navigation now precedes main. Skipping must bypass it.
    await adminPage.keyboard.press("Tab");
    assert.equal(
      await adminPage.locator(":focus").getAttribute("name"),
      "code",
    );
    await adminPage.locator(".skip-link").focus();
    await adminPage.keyboard.press("Tab");
    assert.match(
      await adminPage.locator(":focus").textContent(),
      /Administration menu/,
    );
    await adminPage.keyboard.press("Enter");
    await adminPage.keyboard.press("Tab");
    assert.equal(
      await adminPage.locator(":focus").getAttribute("href"),
      "/admin/overview",
    );
    await adminPage.keyboard.press("Tab");
    assert.equal(
      await adminPage.locator(":focus").getAttribute("href"),
      "/admin",
    );
    await adminPage.keyboard.press("Escape");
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
    await adminPage.goto(origin + "/admin/overview");
    const ranges = adminPage.getByRole("navigation", {
      name: "Activity period",
    });
    await ranges.getByRole("link", { name: "28 days" }).click();
    await adminPage.waitForURL(origin + "/admin/overview?days=28");
    await adminPage.getByText("Daily figures", { exact: true }).click();
    assert.equal(await adminPage.locator(".chart-table tbody tr").count(), 28);
    assert(
      await adminPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await adminPage.getByRole("link", { name: "Full report" }).click();
    await adminPage.waitForURL(/\/admin\/reports\?from=/);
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
    await adminPage
      .locator("summary")
      .filter({ hasText: "Booking hold duration" })
      .press("Enter");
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
    const conversationBookings = [];
    const additionalScreens = {
      public: [],
      traveler: [],
      provider: [],
      administrator: [],
    };
    for (const path of [
      "/manage/new/tour",
      "/manage/new/property",
      "/manage/new/vehicle",
    ]) {
      const denied = await customerPage.request.get(origin + path);
      assert.equal(denied.status(), 403);
      assert.doesNotMatch(
        await denied.text(),
        /name="media_ids"|id="listing-draft"/,
      );
    }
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
      const credential = await chooseFiles(applicantPage, kind);
      const editor = applicantPage.locator("#listing-draft");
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
      await checkDraft(applicantPage, kind, title, credential);
      const editUrl = applicantPage.url();
      const listingId = new URL(editUrl).pathname.split("/").pop();
      if (kind === "vehicle") {
        fillUploadHistory(listingId);
        await checkOlderFiles(applicantPage, credential);
      }
      if (kind !== "tour")
        additionalScreens[kind] = [
          "/manage/new/" + kind,
          "/manage/" + listingId,
          "/inventory/" + listingId,
        ];
      await applicantPage
        .getByRole("button", { name: "Submit for review", exact: true })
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
        .getByRole("button", { name: "Approve listing", exact: true })
        .click();
      await listingReview
        .getByText(new RegExp(kind + ".*approved.*Revision"))
        .first()
        .waitFor();
      await applicantPage.goto(editUrl);
      await applicantPage
        .getByRole("button", { name: "Publish listing", exact: true })
        .click();
      await applicantPage.getByText(/Status: approved.*Published/).waitFor();

      const confirm = applicantPage.getByRole("checkbox", {
        name: "Take this listing off the public site",
      });
      assert.equal(
        await confirm.evaluate((el) => el.validity.valueMissing),
        true,
      );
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
      const { kind, listingId, start, end, quantity, resource_id } = scenario;
      const input = (date) =>
        kind === "property" ? date : pakistanInput(date);
      await customerPage.goto(origin + "/date-search?kind=" + kind);
      const search = customerPage.getByRole("search");
      await search.locator('[name="start"]').fill(input(start));
      await search.locator('[name="end"]').fill(input(end));
      if (kind !== "vehicle")
        await search.locator('[name="quantity"]').fill(String(quantity));
      await search.getByRole("button", { name: "Check dates" }).click();
      const option = customerPage.locator(
        'a[href^="/availability/' + listingId + '?"]',
      );
      await option.waitFor();
      const result = await option
        .locator("xpath=ancestor::article")
        .locator("strong")
        .textContent();
      assert.match(result, /^PKR [0-9,.]+ total$/);
      await option.click();
      await customerPage.waitForURL("**/availability/" + listingId + "?*");
      if (kind === "property") {
        // A fresh signed-out session must retain a choice through ordinary
        // HTML form posts and registration links, even without JavaScript.
        const choice = new URL(customerPage.url());
        await visitor.goto(choice.href);
        await visitor
          .getByRole("button", { name: "Check availability and price" })
          .click();
        await visitor.locator(".breakdown").waitFor();
        await visitor
          .getByRole("button", { name: "Sign in for a price quote" })
          .click();
        await visitor.waitForURL("**/login?*");
        await visitor
          .getByRole("link", { name: "Create a new account", exact: true })
          .click();
        await visitor.waitForURL("**/register?*");
        await visitor
          .getByRole("link", {
            name: "Already have an account? Sign in",
            exact: true,
          })
          .click();
        await visitor.waitForURL("**/login?*");
        const next = new URL(visitor.url());
        assert.equal(next.searchParams.get("listing"), listingId);
        for (const key of ["resource_id", "from", "to", "quantity"])
          assert.equal(
            next.searchParams.get(key),
            choice.searchParams.get(key),
          );
      }
      const quoteButton = customerPage.getByRole("button", {
        name: /Create five-minute quote/,
      });
      const quoteForm = customerPage
        .locator("form")
        .filter({ has: quoteButton });
      const value = (name) =>
        quoteForm.locator('[name="' + name + '"]').inputValue();
      assert.equal(await value("resource_id"), resource_id);
      assert.equal(await value("quantity"), String(quantity));
      for (const [name, expected] of [
        ["start", start],
        ["end", end],
      ]) {
        if (kind === "tour")
          assert.equal(Date.parse(await value(name)), Date.parse(expected));
        else assert.equal(await value(name), input(expected));
      }
      await quoteForm
        .getByRole("button", { name: "Check availability and price" })
        .click();
      await customerPage.locator(".breakdown").waitFor();
      assert.equal(
        await customerPage
          .locator(".breakdown .section-heading strong")
          .textContent(),
        result.replace(/ total$/, ""),
      );
      if (kind === "property") {
        const rooms = quoteForm.locator('[name="quantity"]');
        await rooms.fill(String(quantity + 1));
        assert.equal(await customerPage.locator(".breakdown").count(), 0);
        await rooms.fill(String(quantity));
        await quoteForm
          .getByRole("button", { name: "Find alternative dates" })
          .click();
        await customerPage
          .getByRole("heading", { name: "Available alternatives" })
          .waitFor();
        await quoteForm.locator('[name="end"]').fill("");
        assert.equal(
          await customerPage.locator(".availability-result").count(),
          0,
        );
        await quoteForm.locator('[name="end"]').fill(input(end));
      }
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
      await openWaitingRequest({
        origin,
        adminPage,
        providerPage: scenario.providerPage,
        bookingUrl,
        kind,
        listingId,
      });
      await apply(scenario.providerPage, "accept", "confirmed");
      await scenario.providerPage
        .getByRole("navigation", { name: "Provider", exact: true })
        .waitFor();
      assert.equal(
        new URL(scenario.providerPage.url()).searchParams.get("view"),
        "provider",
      );
      assert.match(
        await scenario.providerPage
          .getByRole("link", { name: "Payment and refunds", exact: true })
          .getAttribute("href"),
        /payment\?view=provider$/,
      );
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
      await customerPage.emulateMedia({ media: "print" });
      assert.equal(
        await customerPage
          .locator(".booking-voucher .service-interval")
          .isVisible(),
        true,
      );
      assert.equal(await customerPage.locator(".print-only").isVisible(), true);
      assert.equal(await customerPage.locator(".rail").isVisible(), false);
      assert.equal(
        await customerPage
          .getByRole("button", { name: "Print voucher" })
          .isVisible(),
        false,
      );
      await customerPage.emulateMedia({ media: "screen" });
      assert.equal(
        await customerPage
          .getByRole("button", { name: "Print voucher" })
          .isVisible(),
        true,
      );
      assert.equal(
        await customerPage
          .getByRole("link", { name: "Back to booking" })
          .getAttribute("href"),
        new URL(bookingUrl).pathname,
      );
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
      await scenario.providerPage.goto(bookingUrl + "?view=provider");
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
      await adminPage.goto(paymentUrl + "?view=admin");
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
      await adminPage
        .getByRole("navigation", { name: "Administration", exact: true })
        .waitFor();
      assert.equal(new URL(adminPage.url()).searchParams.get("view"), "admin");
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
      const completedPath = new URL(completedUrl).pathname;
      const completedId = completedPath.split("/").pop();
      for (const id of [
        new URL(bookingUrl).pathname.split("/").pop(),
        completedId,
      ]) {
        conversationBookings.push({ id, providerPage: scenario.providerPage });
      }
      const listingPath = "/listings/" + scenario.listingId;
      additionalScreens.public.push(
        listingPath,
        listingPath + "/reviews",
        "/availability/" + scenario.listingId,
      );
      additionalScreens.traveler.push(
        completedPath,
        completedPath + "/payment",
      );
      additionalScreens.administrator.push(completedPath + "?view=admin");
      if (scenario.providerPage === guidePage) {
        additionalScreens.provider.push(
          "/manage/" + scenario.listingId,
          "/inventory/" + scenario.listingId,
          completedPath + "?view=provider",
        );
      }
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
      const provider = scenario.providerPage;
      const replies = origin + "/manage/reviews";
      await provider.goto(replies);
      const received = provider
        .locator("article")
        .filter({ hasText: reviewBody });
      const reply = "Thank you for sharing your experience.";
      await received.getByLabel("Provider reply").fill(reply);
      await received.getByRole("button", { name: "Save reply" }).click();
      await provider.getByText("Reply saved.", { exact: true }).waitFor();
      await provider
        .getByRole("link", { name: "Answered", exact: true })
        .click();
      await received.getByText(reply, { exact: false }).first().waitFor();
      const reviewPath =
        origin + "/listings/" + scenario.listingId + "/reviews";
      const publicReply = await visitor.goto(reviewPath);
      assert.equal(publicReply.status(), 200);
      await visitor.getByText(reply, { exact: false }).waitFor();
      assert.doesNotMatch(
        await publicReply.text(),
        /name="robots" content="noindex"|\/assets\/(?:workspace-|dashboard-|review-queue-)/,
      );
      if (scenario.kind === "property") {
        await provider.goto(reviewPath);
        const reported = provider
          .locator("article")
          .filter({ hasText: reviewBody });
        const evidence = "Private browser report, staff only.";
        await reported.locator("summary").click();
        await reported.getByLabel("Reason").fill(evidence);
        await reported.getByRole("button", { name: "Send report" }).click();
        await provider
          .getByText("Your report has been sent for review.")
          .waitFor();
        assert.ok(
          !(
            await (await provider.goto(replies + "?filter=replied")).text()
          ).includes(evidence),
        );
        assert.ok(
          !(
            await (await customerPage.goto(origin + "/workspace")).text()
          ).includes(evidence),
        );
        await adminPage.goto(origin + "/admin/overview");
        await adminPage.getByRole("link", { name: /Reported reviews/ }).click();
        const queue = adminPage
          .locator("article")
          .filter({ hasText: reviewBody });
        await queue.getByText(evidence, { exact: true }).waitFor();
        await queue
          .getByLabel("Moderation reason")
          .fill("Temporary visibility check");
        await queue.getByRole("button", { name: "Hide review" }).click();
        await adminPage.getByText("Review hidden.", { exact: true }).waitFor();
        assert.ok(
          !(await (await visitor.goto(reviewPath)).text()).includes(reviewBody),
        );
        await adminPage
          .getByRole("link", { name: "Hidden", exact: true })
          .click();
        await queue
          .getByLabel("Moderation reason")
          .fill("Visibility check completed");
        await queue.getByRole("button", { name: "Restore review" }).click();
        await adminPage
          .getByText("Review restored.", { exact: true })
          .waitFor();
        const restored = await (await visitor.goto(reviewPath)).text();
        assert.ok(
          restored.includes(reviewBody) && !restored.includes(evidence),
        );
      }
    }

    // Move an exact synthetic adjustment into a payout reservation and
    // release it. No external processor or bank credentials are involved.
    const finance = origin + "/finance";
    assert.equal((await visitor.goto(finance)).status(), 401);
    assert.equal((await customerPage.goto(finance)).status(), 403);
    if (measureChats) await measureChats(conversationBookings, customerPage);
    const guideId = (await account(guidePage)).id;
    const balance = async (page) => {
      const response = await page.request.get(
        origin + "/api/v1/finance/statement",
      );
      assert.equal(response.status(), 200);
      return (await response.json()).data.statement;
    };
    const before = await balance(guidePage);
    await adminPage.goto(finance);
    await adminPage
      .locator("summary")
      .filter({ hasText: "Record a provider adjustment" })
      .click();
    const adjust = adminPage.locator(".finance-command");
    await adjust.getByLabel("Provider ID").fill(guideId);
    await adjust.getByRole("combobox").selectOption("increase");
    await adjust.getByLabel("Amount in PKR").fill("302.50");
    await adjust.getByLabel("Reason").fill("Browser test adjustment");
    await adjust.getByRole("button", { name: "Record adjustment" }).click();
    await adminPage
      .locator(".ledger-list li")
      .filter({ hasText: guideId })
      .getByText("PKR 302.50")
      .waitFor();
    await guidePage.goto(finance + "?mine=true&section=payouts");
    assert.equal(
      BigInt((await balance(guidePage)).available_minor),
      BigInt(before.available_minor) + 30250n,
    );
    await guidePage.getByLabel("Amount in PKR").fill("100.00");
    await guidePage.getByRole("button", { name: "Request payout" }).click();
    await guidePage
      .locator("article .state-label")
      .filter({ hasText: "requested" })
      .waitFor();
    assert.equal(
      BigInt((await balance(guidePage)).reserved_minor),
      BigInt(before.reserved_minor) + 10000n,
    );
    await adminPage.goto(finance + "?section=payouts&state=pending");
    const payout = adminPage
      .locator(".statement-row")
      .filter({ hasText: guideId });
    await payout
      .locator("summary")
      .filter({ hasText: "Release a failed payout" })
      .click();
    await payout.getByLabel("Failure reason").fill("Test reservation returned");
    await payout.getByRole("button", { name: "Release failed payout" }).click();
    await payout.waitFor({ state: "detached" });
    const after = await balance(guidePage);
    assert.equal(after.reserved_minor, before.reserved_minor);
    assert.equal(
      BigInt(after.available_minor),
      BigInt(before.available_minor) + 30250n,
    );
    await guidePage.reload();
    await guidePage
      .locator("article .state-label")
      .filter({ hasText: "failed" })
      .waitFor();
    assert.equal(
      await guidePage.locator('button:has-text("Record adjustment")').count(),
      0,
    );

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
      await customerPage.locator("main:focus").waitFor();
      if (path === "/workspace") {
        const preferences = customerPage.getByRole("link", {
          name: "Preferences",
          exact: true,
        });
        await preferences.focus();
        await customerPage.keyboard.press("Enter");
        await customerPage.locator("#preferences:focus").waitFor();
        await customerPage.keyboard.press("Tab");
        await customerPage.locator("#preferences input:focus").waitFor();
      }
    }
    await checkAuditHistory(adminPage, origin);
    if (
      process.env.AXE_CORE_PATH ||
      process.env.FINDOTRIP_TEXT_LOAD === "1" ||
      process.env.FINDOTRIP_SCREENS_LOAD === "1"
    ) {
      const { checkScreens } = await import("./screen-audit.mjs");
      await checkScreens({
        browser,
        origin,
        axePath: process.env.AXE_CORE_PATH,
        extra: additionalScreens,
        sessions: {
          ...Object.fromEntries(
            await Promise.all(
              providers
                .filter(({ kind }) => kind !== "tour")
                .map(async ({ page, kind }) => [
                  kind,
                  await page.context().storageState(),
                ]),
            ),
          ),
          administrator: await adminPage.context().storageState(),
          traveler: await customerPage.context().storageState(),
          provider: await guidePage.context().storageState(),
        },
      });
    }
    for (const scenario of cases) {
      if (scenario.editUrl) {
        await scenario.providerPage.goto(scenario.editUrl);
        await scenario.providerPage
          .getByRole("button", { name: "Unpublish listing", exact: true })
          .click();
        await scenario.providerPage
          .getByText(/Status: approved.*Not public/)
          .waitFor();
      }
    }
    assert.deepEqual(browserErrors, []);
    assert.equal((await account(customerPage)).email, customer.email);
    assert.equal((await account(guidePage)).email, guide.email);
    assert.equal((await account(adminPage)).email, administrator.email);
  } finally {
    await browser.close();
  }
}
