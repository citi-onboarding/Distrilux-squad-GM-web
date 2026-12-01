import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the customer profile without automatically detectable WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.goto("/prototype/customer-profile");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Mercado Boa Vista",
    }),
  ).toBeVisible();

  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("renders the design system showcase without automatically detectable WCAG 2.1 A/AA violations", async ({
  page,
}) => {
  await page.goto("/prototype/design-system");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Design system",
    }),
  ).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});

test("shows a visible 2px focus indicator when navigating to a filter field with Tab", async ({
  page,
}) => {
  await page.goto("/prototype/customer-profile");

  const statusSelect = page.getByRole("combobox", { name: "Situação" });
  await expect(statusSelect).toBeVisible();

  for (let press = 0; press < 15; press += 1) {
    await page.keyboard.press("Tab");
    const isFocused = await statusSelect.evaluate(
      (element) => document.activeElement === element,
    );
    if (isFocused) {
      break;
    }
  }

  await expect(statusSelect).toBeFocused();

  const focusStyle = await statusSelect.evaluate((element) => {
    const styles = window.getComputedStyle(element);
    return {
      outlineStyle: styles.outlineStyle,
      outlineWidth: Number.parseFloat(styles.outlineWidth),
    };
  });

  expect(focusStyle.outlineStyle).toBe("solid");
  expect(focusStyle.outlineWidth).toBeGreaterThanOrEqual(2);
});
