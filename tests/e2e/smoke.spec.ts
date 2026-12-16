import { test, expect } from '@playwright/test'

test('home page loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Find a pet a home')
})

test('pet page shows similar pets and navigates between them', async ({
  page,
}) => {
  await page.goto('/pets?species=%5B%22dog%22%5D')
  const firstCard = page.locator('main a[href^="/pets/"][aria-label]').first()
  await firstCard.waitFor({ state: 'visible' })
  await firstCard.click()
  await page.waitForURL(/\/pets\/[0-9a-f-]{36}$/)

  const section = page.getByRole('region', { name: /^More dogs like / })
  await expect(section).toBeVisible()
  const cards = section.locator('a[href^="/pets/"][aria-label]')
  await expect(cards.first()).toBeVisible()
  expect(await cards.count()).toBeLessThanOrEqual(4)

  const firstPetPath = new URL(page.url()).pathname
  const similarHrefs = await cards.evaluateAll((links) =>
    links.map((a) => a.getAttribute('href')),
  )
  expect(similarHrefs).not.toContain(firstPetPath)

  const nextPath = similarHrefs[0]!
  await cards.first().click()
  await page.waitForURL((url) => url.pathname === nextPath)
  await expect(page.locator('h1')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

  const nextSection = page.getByRole('region', { name: /^More dogs like / })
  const nextCards = nextSection.locator('a[href^="/pets/"][aria-label]')
  await expect(nextCards.first()).toBeVisible()
  const nextHrefs = await nextCards.evaluateAll((links) =>
    links.map((a) => a.getAttribute('href')),
  )
  expect(nextHrefs).not.toContain(nextPath)
})

test('"See all" link opens browse filtered by species', async ({ page }) => {
  await page.goto('/pets?species=%5B%22dog%22%5D')
  const firstCard = page.locator('main a[href^="/pets/"][aria-label]').first()
  await firstCard.waitFor({ state: 'visible' })
  await firstCard.click()
  await page.waitForURL(/\/pets\/[0-9a-f-]{36}$/)

  await page.getByRole('link', { name: /See all dogs/ }).click()
  await page.waitForURL(/\/pets\?species=/)
  expect(['1', null]).toContain(new URL(page.url()).searchParams.get('page'))
  expect(new URL(page.url()).searchParams.getAll('species').join()).toMatch(
    /dog/,
  )
  await expect(page.getByRole('button', { name: 'Remove filter' })).toHaveCount(
    1,
  )
  await expect(
    page.getByRole('button', { name: 'Clear all filters' }),
  ).toBeVisible()
})
