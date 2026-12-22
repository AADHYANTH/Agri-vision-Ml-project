import { readFile } from "node:fs/promises";
import { test, expect, type Locator, type Page } from "@playwright/test";

const route = {
  crop: "/predictors/crop-recommendation",
  yield: "/predictors/yield-predction",
  price: "/predictors/price-prediction",
  disease: "/predictors/crop-disease-predction",
};

const photo = "public/images/plant-disease.jpg";

const alert = (page: Page) => page.locator("[role=alert]:not(#__next-route-announcer__)");

async function select(page: Page, label: string, value: string) {
  const field = page.getByRole("combobox", { name: label, exact: true });
  // Use the visible label to focus the field, then search and choose by name.
  await page.getByText(label, { exact: true }).click();
  await expect(field).toBeFocused();
  await field.fill(value);
  await page.getByRole("option", { name: value, exact: true }).click();
}

async function inference(page: Page, button: string, api: string) {
  const response = page.waitForResponse(
    (response) => response.request().method() === "POST" &&
      new URL(response.url()).pathname === `/api/${api}`,
  );
  await page.getByRole("button", { name: button }).click();
  const result = await response;
  expect(result.ok(), result.ok() ? undefined : await result.text()).toBe(true);
  return result;
}

async function pdf(page: Page, dialog: Locator, kind: string) {
  const downloaded = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save this report (PDF)" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(new RegExp(`^agrivision-${kind}-.*\\.pdf$`));
  expect((await readFile(await file.path())).subarray(0, 5).toString()).toBe("%PDF-");
}

const browserErrors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const failures: string[] = [];
  browserErrors.set(page, failures);
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|uncaught/i.test(message.text())) {
      failures.push(message.text());
    }
  });
});

test.afterEach(({ page }) => {
  expect(browserErrors.get(page)).toEqual([]);
});

test.describe("crop recommendation", () => {
  test("opens from the tools page, recommends a named crop, and downloads the report", async ({ page }) => {
    await page.goto("/predictors");
    await page.getByRole("main").getByRole("link", { name: "Crop recommendation", exact: true }).click();
    const response = await inference(page, "Get crop recommendation", "recommend");
    const { crop } = await response.json();
    const dialog = page.getByRole("dialog", { name: "Your crop recommendation" });
    await expect(dialog.getByText(crop, { exact: true })).toBeVisible();
    await pdf(page, dialog, "recommendation");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Get crop recommendation" })).toBeFocused();
    await page.goto("/dashboard");
    const card = page.getByRole("article").filter({ hasText: "Crop recommendation" });
    await expect(card).toContainText(crop);
  });

  test("accepts realistic nitrogen and decimal soil readings", async ({ page }) => {
    await page.goto(route.crop);
    for (const [label, value] of Object.entries({
      Nitrogen: "90", Potassium: "43", Phosphorus: "42",
      "Temperature (°C)": "21", "Humidity (%)": "82", pH: "6.5", "Rainfall (mm)": "203",
    })) {
      await page.getByRole("spinbutton", { name: label, exact: true }).fill(value);
    }
    await inference(page, "Get crop recommendation", "recommend");
    await expect(page.getByRole("dialog").getByText("rice", { exact: true })).toBeVisible();
  });

  test("explains invalid soil values and accepts a correction", async ({ page }) => {
    await page.goto(route.crop);
    const nitrogen = page.getByRole("spinbutton", { name: "Nitrogen" });
    await nitrogen.fill("141");
    await page.getByRole("button", { name: "Get crop recommendation" }).click();
    await expect(alert(page)).toHaveText("Check the highlighted soil and weather fields.");
    await expect(nitrogen).toBeFocused();
    await expect(page.getByText("Nitrogen must be between 0 and 140.")).toBeVisible();
    await nitrogen.fill("2");
    await inference(page, "Get crop recommendation", "recommend");
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});

test.describe("yield estimate", () => {
  test("searches all three dropdowns and keeps a fractional area in quick mode", async ({ page }) => {
    await page.goto(route.yield);
    await select(page, "Crop", "Rice");
    await select(page, "Season", "Kharif");
    await select(page, "State", "Kerala");
    await page.getByRole("spinbutton", { name: "Farm area (hectares)" }).fill("0.05");
    const response = await inference(page, "Get yield estimate", "yield");
    expect(response.request().postDataJSON()).toMatchObject({ Area: 0.05, Production: 0.125 });
    const dialog = page.getByRole("dialog", { name: "Your yield estimate" });
    await expect(dialog).toContainText(/\d.*tonnes per hectare/);
    await pdf(page, dialog, "yield");
  });

  test("estimates yield from farm data on a narrow screen, accepting zero pesticide", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto(route.yield);
    await page.getByRole("button", { name: "My farm data" }).click();
    await select(page, "Crop", "Wheat");
    await select(page, "Season", "Rabi");
    await select(page, "State", "Punjab");
    await page.getByRole("spinbutton", { name: "Farm area (hectares)" }).fill("3.5");
    await page.getByRole("spinbutton", { name: "Total production (tonnes)" }).fill("14");
    await page.getByRole("spinbutton", { name: "Fertilizer used (kg)" }).fill("150");
    await page.getByRole("spinbutton", { name: "Pesticide used (litres or kg)" }).fill("0");
    const response = await inference(page, "Get yield estimate", "yield");
    expect(response.request().postDataJSON()).toMatchObject({ Pesticide: 0, Production: 14 });
    const dialog = page.getByRole("dialog", { name: "Your yield estimate" });
    await expect(dialog).toContainText(/\d.*tonnes per hectare/);
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "Quick estimate" }).click();
    const quick = await inference(page, "Get yield estimate", "yield");
    expect(quick.request().postDataJSON()).toMatchObject({ Pesticide: 7, Production: 8.75 });
  });

  test("focuses missing dropdowns and explains missing advanced data", async ({ page }) => {
    await page.goto(route.yield);
    await page.getByRole("button", { name: "Get yield estimate" }).click();
    await expect(page.getByRole("combobox", { name: "Crop" })).toBeFocused();
    await expect(page.getByText("Please select a crop", { exact: true })).toBeVisible();
    await select(page, "Crop", "Rice");
    await select(page, "Season", "Kharif");
    await select(page, "State", "Kerala");
    await page.getByRole("button", { name: "My farm data" }).click();
    await page.getByRole("button", { name: "Get yield estimate" }).click();
    await expect(page.getByRole("spinbutton", { name: "Total production (tonnes)" })).toBeFocused();
    await expect(alert(page)).toContainText("Check the highlighted farm data fields.");
  });
});

test.describe("market price", () => {
  test("submits the prefilled example and downloads a price report", async ({ page }) => {
    await page.goto(route.price);
    const response = await inference(page, "Get price estimate", "price");
    expect(response.request().postDataJSON()).toMatchObject({ State: "Gujarat", Market: "Damnagar" });
    const dialog = page.getByRole("dialog", { name: "Your price estimate" });
    await expect(dialog).toContainText(/₹\s*[\d,.]+\s*\/ quintal/);
    await pdf(page, dialog, "price");
  });

  test("finds another recorded price by choosing all six matching values", async ({ page }) => {
    await page.goto(route.price);
    for (const [label, value] of [
      ["State", "Kerala"], ["District", "Alappuzha"], ["Market (mandi)", "Alappuzha"],
      ["Commodity", "Banana"], ["Variety", "Nendra Bale"], ["Grade", "Large"],
    ]) {
      await select(page, label, value);
    }
    const response = await inference(page, "Get price estimate", "price");
    expect(response.request().postDataJSON()).toMatchObject({
      State: "Kerala", Market: "Alappuzha", Commodity: "Banana", Variety: "Nendra Bale", Grade: "Large",
    });
    await expect(page.getByRole("dialog", { name: "Your price estimate" })).toContainText(/₹\s*[\d,.]+/);
  });

  test("changing a district clears stale market and crop choices", async ({ page }) => {
    await page.goto(route.price);
    await select(page, "District", "Ahmedabad");
    await expect(page.getByText("Select a market first", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Get price estimate" }).click();
    await expect(page.getByRole("combobox", { name: "Market (mandi)" })).toBeFocused();
    await expect(page.getByText("Please select a market", { exact: true })).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("leaf disease check", () => {
  test("classifies a JPEG, shows the heatmap, and downloads a report", async ({ page }) => {
    await page.goto(route.disease);
    await page.locator('input[type="file"]').setInputFiles(photo);
    const response = await inference(page, "Check for disease", "disease");
    const result = await response.json();
    const dialog = page.getByRole("dialog", { name: "Disease check result" });
    await expect(dialog.getByText(result.prediction, { exact: true })).toBeVisible();
    expect(result.heatmap_image).toBeTruthy();
    await dialog.getByRole("button", { name: "Highlighted areas" }).click();
    await expect(dialog.getByRole("img", { name: "Areas that influenced the diagnosis" })).toBeVisible();
    await pdf(page, dialog, "disease");
  });

  test("replaces a selected image and classifies a PNG", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto(route.disease);
    const png = await page.evaluate(async () => {
      const image = new Image();
      image.src = "/images/plant-disease.jpg";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      canvas.getContext("2d")?.drawImage(image, 0, 0, 128, 128);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    const input = page.locator('input[type="file"]');
    await input.setInputFiles(photo);
    await expect(page.getByRole("img", { name: "Leaf photo preview" })).toBeVisible();
    await input.setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
    await expect(page.getByRole("img", { name: "Leaf photo preview" })).toHaveAttribute("src", /^data:image\/png/);
    await inference(page, "Check for disease", "disease");
    await expect(page.getByRole("dialog", { name: "Disease check result" })).toBeVisible();
  });

  test("rejects a non-image and enables submission after a valid replacement", async ({ page }) => {
    await page.goto(route.disease);
    const input = page.locator('input[type="file"]');
    await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Not a photo") });
    await expect(alert(page)).toHaveText("Only JPEG and PNG images are allowed.");
    await expect(page.getByRole("button", { name: "Check for disease" })).toBeDisabled();
    await input.setInputFiles(photo);
    await expect(alert(page)).toBeHidden();
    await inference(page, "Check for disease", "disease");
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});
