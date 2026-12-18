import { expect, test } from "@playwright/test"

test("runs a short meeting and keeps the roster across reload", async ({ page }) => {
  await page.clock.install({ time: 0 })
  await page.goto("/")
  await page.clock.pauseAt(1000)

  await page.getByLabel("Roster, one group per line").fill("Eng: Ana, Ben\nFDE: Cy")
  await page.getByLabel("Minutes").fill("1")
  await page.getByLabel("Wrap-up").fill("0")

  await page.getByRole("button", { name: "FDE", exact: true }).click()
  await expect(page.locator("#order li")).toHaveCount(2)
  await page.getByRole("button", { name: "FDE", exact: true }).click()
  await expect(page.locator("#order li")).toHaveCount(3)

  await page.getByRole("button", { name: "Start" }).click()
  const order = await page.locator("#order li").allTextContents()
  await expect(page.locator("#who")).toHaveText(order[0])
  await expect(page.locator("#left")).toHaveText("1:00")

  await page.clock.fastForward(20000)
  await expect(page.locator("#left")).toHaveText("0:40")

  await page.keyboard.press("Space")
  await expect(page.locator("#who")).toHaveText(order[1])
  await page.keyboard.press("n")
  await expect(page.locator("#who")).toHaveText(order[2])
  await page.keyboard.press("n")
  await expect(page.locator("#who")).toHaveText("Wrap-up")

  await page.clock.fastForward(50000)
  await expect(page.locator("#left")).toHaveClass(/stage__time--over/)
  await expect(page.locator("#left")).toHaveText("-0:10")

  await page.reload()
  await expect(page.locator("#roster")).toHaveValue("Eng: Ana, Ben\nFDE: Cy")
  await expect(page.locator("#who")).toHaveText("Wrap-up")

  await page.getByRole("button", { name: "Reset" }).click()
  await expect(page.locator("#who")).toHaveText("Not started")
  await expect(page.locator("#order li")).toHaveCount(3)
})
