import { expect, test } from "@playwright/test";

test.describe("CashOut Sentinel E2E (Emulator Suite)", () => {
  test("unauthenticated user is redirected to /login and wrong password shows generic error", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);

    await page.fill("#email", "e2e-nonexistent@cashout.local");
    await page.fill("#password", "wrongpass");
    await page.click('button[type="submit"]');
    await expect(
      page.getByText("Invalid credentials or account disabled.")
    ).toBeVisible();
  });

  test("unauthenticated Firestore REST read is denied by Security Rules", async ({
    request,
  }) => {
    const res = await request.get(
      "http://127.0.0.1:8080/v1/projects/cashout-sentinel/databases/(default)/documents/complaints"
    );
    expect(res.status()).toBe(403);
  });
});
