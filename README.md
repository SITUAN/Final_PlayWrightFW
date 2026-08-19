# Login Test Suite — ShopVN

Playwright + TypeScript UI automation for the login page of
<https://testing.platformforge.dev/login>, reported with Allure and run on
GitHub Actions.

Seven tests across four areas:

1. **Login** (UI) — sign in with a pre-existing account.
2. **Login — invalid credentials** (UI, data-driven) — four rejection scenarios
   loaded from a JSON data file.
3. **Checkout** (UI) — add the first product to the cart, verify the cart, fill in
   the recipient details and place the order with COD.
4. **Profile** (API + UI) — update the account's full name through
   `PATCH /api/profile`, then confirm the change through the API and in the UI.

No account is created or deleted. Both tests that change state undo it in
`afterEach`: the checkout test deletes the order it placed, and the profile test
writes the original name back.

## Quick start

```bash
npm ci
npm run install:browsers                 # playwright install --with-deps chromium
npm test                                 # run the test
npm run test:headed                      # watch the browser
npm run report                           # open the Playwright HTML report
npm run report:stop                      # shut down forgotten report servers
npm run report:allure                    # build + open the Allure report
npm run allure:generate                  # build it without opening a browser
npm run allure:open                      # serve a report built earlier
```

## Reports

Two reports are produced from the same run, because they answer different
questions:

| | Allure | Playwright HTML |
| --- | --- | --- |
| Command | `npm run report:allure` | `npm run report` |
| Output | `allure-report/` | `playwright-report/` |
| Good at | test-case structure, trends across runs, failure categories | replaying a failure — trace viewer, video, screenshots |

### Allure

`allure-playwright` is registered as a reporter in
[playwright.config.ts](playwright.config.ts) and writes raw results to
`allure-results/` on every run. Turning those into the HTML report needs
`npm run report:allure` ([scripts/allure-report.js](scripts/allure-report.js)),
which does three things the bare CLI does not:

- **Carries history forward.** Allure reads the previous run's history out of
  the *results* folder, but `allure generate --clean` wipes the report first.
  The script copies `allure-report/history/` back into `allure-results/`
  beforehand, which is what keeps the **Trend** and **Retries** widgets
  populated instead of showing every run as the first one.
- **Fails legibly.** With no results the CLI prints a stack trace; here you are
  told to run the suite first.
- **Serves the report.** The report loads its data over XHR, so opening
  `index.html` off disk shows an empty shell. `allure open` starts a real
  server on a free port.

Reported detail is tuned in the reporter options:

- `detail: false` hides Playwright's own `pw:api` entries — every `click`, every
  `expect`. The specs narrate themselves with `test.step`, and keeping both
  would bury those titles.
- The **Environment** widget and the **Categories** tab come from
  [src/config/allure.ts](src/config/allure.ts). Environment records what the run
  was actually pointed at (`BASE_URL` is overridable, so this matters);
  categories sort failures into buckets — rate limiting, timeouts, stale
  selectors, assertion failures — so a red run can be triaged before opening a
  single test.

`allure-results/` is wiped at the start of every run by
[src/config/global-setup.ts](src/config/global-setup.ts). The reporter only
appends, so without that a fixed test would keep appearing as failed. Set
`ALLURE_KEEP_RESULTS=1` to skip the wipe when several `--shard`ed runs
deliberately share one results folder.

The CLI is a Java program, so a JRE has to be on `PATH` — `java -version`
should answer. CI installs Temurin 17 explicitly.

### About `npm run report`

`playwright show-report` runs in the foreground until you press **Ctrl+C**, and
closing the terminal window does not reliably kill it — a forgotten server keeps
holding port 9323 and the next run fails with `EADDRINUSE`.

`npm run report` therefore goes through [scripts/show-report.js](scripts/show-report.js),
which probes for the first free port and uses that instead, printing a notice
when it has to move off 9323. `npm run report:stop`
([scripts/stop-report.js](scripts/stop-report.js)) shuts old servers down; it
checks each process's command line first, so a port used by something unrelated
is reported and left alone rather than killed.

Set `REPORT_PORT` to start the search somewhere other than 9323.

No configuration is required — the defaults in [src/config/env.ts](src/config/env.ts)
and [src/data/accounts.ts](src/data/accounts.ts) point at the public demo
environment and the shared test account. Copy [.env.example](.env.example) to
`.env` to use a different deployment or account.

## Test account

| | |
| --- | --- |
| Username | `tuanho` (override with `TEST_USERNAME`) |
| Password | `Tuanho@1995` (override with `TEST_PASSWORD`) |

## Folder tree

Framework code lives in `src/`, split by responsibility. `tests/` contains
**specs only**, grouped by feature.

```
src/
  api/                     API layer
    HttpClient.ts            transport: URLs, headers, 429 retry, error unwrapping
    AuthApi.ts               /auth/login · /auth/me
    ProfileApi.ts            /profile — GET and PATCH (multipart)
    ApiClient.ts             facade: api.auth.* / api.profile.*
    types.ts                 API response contracts
  config/
    env.ts                   base URL, routes, API endpoints
    allure.ts                Allure environment widget + failure categories
    global-setup.ts          wipes stale allure-results before a run
  data/
    accounts.ts              the account's credentials
    login-data.ts            loads + types the JSON negative login cases
    checkout-data.ts         recipient details + payment-method values
    profile-data.ts          builds the unique full name the profile test writes
  fixtures/
    test-fixtures.ts         injects page objects + API client into every test
  pages/                   Page Object Model
    BasePage.ts              navigation, waits, session-storage access
    LoginPage.ts             /login
    HomePage.ts              /home — header + product grid
    CartPage.ts              /cart
    CheckoutPage.ts          /checkout — form, payment, confirmation
    OrdersPage.ts            /orders — used to clean up the created order

test-data/                 JSON test data — edited without touching test code
  login/
    invalid-credentials.json TC-LOGIN-02 … TC-LOGIN-05

tests/
  auth/
    login.spec.ts            TC-LOGIN-01
    login-invalid.spec.ts    TC-LOGIN-02 … TC-LOGIN-05 (data-driven)
  shop/
    checkout.spec.ts         TC-CART-01
  profile/
    update-profile.spec.ts   TC-PROFILE-01

scripts/                   report helpers (see "Reports")
  show-report.js             opens the Playwright HTML report on a free port
  stop-report.js             kills forgotten report servers
  allure-report.js           generates the Allure report, keeping trend history
  allure-open.js             serves an already-generated Allure report

playwright.config.ts       testDir: ./tests, projects, timeouts, reporters
tsconfig.json              strict mode + @api / @config / @data / @fixtures / @pages /
                           @test-data aliases
```

Path aliases are declared in [tsconfig.json](tsconfig.json) and resolved natively
by Playwright, so specs never contain `../../../`:

```ts
import { test, expect } from '@fixtures/test-fixtures';
import { STANDARD_ACCOUNT } from '@data/accounts';
```

| Alias | Resolves to |
| --- | --- |
| `@api/*` | `src/api/*` |
| `@config/*` | `src/config/*` |
| `@data/*` | `src/data/*` |
| `@fixtures/*` | `src/fixtures/*` |
| `@pages/*` | `src/pages/*` |
| `@test-data/*` | `test-data/*` |

## The tests

### TC-LOGIN-01 — logs in successfully with valid credentials

1. `beforeEach` opens `/login` and asserts the test starts signed out.
2. The test fills the credentials and submits, via `loginPage.loginAs(...)`.
3. It verifies the app redirected to `/home` and rendered the authenticated
   header, that a JWT landed in `sessionStorage`, that the cached user is the
   account we signed in with, and that the header greets that same user by name.
4. `afterEach` clears `sessionStorage` / `localStorage`.

The expected display name is **not** hard-coded: the test reads the name the app
itself cached and checks the header matches it, so a renamed profile does not
break the run.

### TC-LOGIN-02 … TC-LOGIN-05 — invalid credentials (data-driven from JSON)

The scenarios live in
[test-data/login/invalid-credentials.json](test-data/login/invalid-credentials.json);
[login-invalid.spec.ts](tests/auth/login-invalid.spec.ts) only describes *how* a
scenario runs. **Adding a case means editing the JSON, not the test code.**

| ID | Scenario | Expected message |
| --- | --- | --- |
| TC-LOGIN-02 | Wrong password, correct username | `Tài khoản hoặc mật khẩu không đúng.` |
| TC-LOGIN-03 | Wrong username, correct password | `Tài khoản hoặc mật khẩu không đúng.` |
| TC-LOGIN-04 | Both username and password wrong | `Tài khoản hoặc mật khẩu không đúng.` |
| TC-LOGIN-05 | Both fields left blank | `Vui lòng nhập đầy đủ tài khoản và mật khẩu.` |

Each case asserts three things: the expected message is shown, the browser stays
on `/login`, and no session token was stored.

TC-LOGIN-02/03/04 all expect the *same* message — the application deliberately
does not reveal whether a username exists.

**Placeholders.** The JSON holds no real credentials. Where a case needs the
valid value, it writes `{{validUsername}}` / `{{validPassword}}`, and
[login-data.ts](src/data/login-data.ts) substitutes them at load time from
`STANDARD_ACCOUNT`. That keeps the `TEST_USERNAME` / `TEST_PASSWORD` environment
overrides working:

```json
{
  "id": "TC-LOGIN-02",
  "title": "wrong password, correct username",
  "username": "{{validUsername}}",
  "password": "WrongPassword123!",
  "expectedError": "Tài khoản hoặc mật khẩu không đúng."
}
```

`expectedError` stays in Vietnamese on purpose — it is the exact string the
application renders, so it is an assertion value rather than prose. Everything
else in the file is English.

JSON imports work because `resolveJsonModule` is enabled in
[tsconfig.json](tsconfig.json), and the `@test-data/*` alias is resolved natively
by Playwright.

### TC-CART-01 — adds the first product to the cart and pays with COD

1. `beforeEach` signs in and asserts the cart badge starts empty.
2. **Add** — clicks "Thêm vào giỏ" on the first product card and checks the
   header badge shows `1`.
3. **Verify the cart** — opens `/cart` and checks it holds exactly that product:
   title count, name, unit price, quantity `1`, line total and grand total all
   agree with the product's price, and shipping is shown.
4. **Recipient details** — on `/checkout`, fills in `Hồ Sĩ Tuấn`, `0385774622`,
   `Hải Châu - Đà Nẵng`, reads the values back, and confirms the order summary
   still shows the same product and total.
5. **COD** — selects "Thanh toán khi nhận hàng (COD)", asserts it is the only
   method selected, and places the order.
6. **Confirm** — checks the success panel shows the recipient, address, total and
   the COD label, captures the order code, then opens `/orders` and verifies the
   order really exists with those details.
7. `afterEach` deletes **that one order** by its code and clears browser storage.

The product name and price are never hard-coded — they are read from the card
that was clicked, so the test still passes if the catalogue changes.

### TC-PROFILE-01 — updates the account full name via `PATCH /profile`

1. `beforeEach` logs in over the API and records the account's current name.
2. The test sends `PATCH /api/profile` with a new full name
   (`multipart/form-data`, per the [API docs](https://testing.platformforge.dev/api-docs/#/Profile/patch_profile))
   and checks the response carries the new name with nothing else changed.
3. It re-reads `GET /api/profile` and `GET /api/auth/me` to confirm the change
   was persisted, not just echoed back.
4. It then logs in through the UI and confirms the header greets the user with
   the new name.
5. `afterEach` writes the original name back and asserts the restore succeeded.

The new name is generated per worker and per run
(`QA Automation w0-<timestamp>`), so a run that dies before its cleanup leaves an
obviously synthetic value rather than something mistakable for a real name.

This spec is marked `serial`: it is the only test that mutates the shared
account, and two renames at once would race on the same field.

## Design

### Page Object Model

The specs contain no selectors. Each page object owns its own locators and
exposes intent-level actions — `loginAs()`, `addFirstProductToCart()`,
`expectContainsOnly()`, `fillShippingInfo()`, `placeOrder()`, `deleteOrder()`.
All of them extend `BasePage`, which centralises navigation, readiness waits and
session access.

If the app changes a `data-testid` or a class name, you edit one file and the
tests keep working.

Note that the login and checkout pages expose `data-testid` attributes, but the
product grid, cart and header controls do not — those page objects fall back to
the application's class names (`.product-card`, `.cart-item`, `header .cart-btn`).

### Hooks

| Spec | `beforeEach` | `afterEach` |
| --- | --- | --- |
| `login.spec.ts` | Open `/login`, assert signed out | Clear browser storage |
| `login-invalid.spec.ts` | Open `/login`, assert signed out | Clear browser storage |
| `checkout.spec.ts` | Sign in, assert the cart is empty | Delete the order the test created, clear browser storage |
| `update-profile.spec.ts` | Log in via API, record the current full name | Write the original name back and assert it was restored |

### Independence

- The cart lives in `localStorage` and Playwright gives every test a fresh
  browser context, so each test starts from an empty cart regardless of what ran
  before.
- Logging in creates no server-side state. Two tests do change server-side state
  and both undo it: the checkout test deletes its order — scoped to that test's
  own order code, so orders created outside the suite are never touched — and the
  profile test restores the name it found rather than a hard-coded one.
- All three tests can run alone, repeatedly, or in parallel. `fullyParallel: true`
  is safe: the login test compares the header against the name the app itself
  cached at login, so it stays correct even while the profile test has the
  account temporarily renamed.

## Continuous integration

[.github/workflows/playwright.yml](.github/workflows/playwright.yml) runs the
suite on every push and pull request against `main` / `master`, on
`ubuntu-latest` with two workers and two retries.

Reporting steps are guarded with `if: !cancelled()` rather than `success()` — a
failed run is exactly when the report matters most. Every run therefore leaves
two downloadable artifacts, `allure-report` and `playwright-report`, kept for 30
days.

Trend history survives between runs through `actions/cache`: `allure-report/history`
is restored before generating and saved afterwards, keyed by branch with a
fallback to the newest cache available. Without it the Trend widget would reset
on every build.

On pushes, the Allure report is also deployed to GitHub Pages at
`https://<owner>.github.io/<repo>/`. **This needs to be switched on once**, under
*Settings → Pages → Build and deployment → Source: "GitHub Actions"*. Until it
is, the `publish` job fails while the `test` job still passes, so the suite is
never blocked by it. Pull requests skip the deploy entirely — a fork has no
write access to Pages.

Two optional repository settings feed the run, both falling back to the defaults
in [src/config/env.ts](src/config/env.ts) and [src/data/accounts.ts](src/data/accounts.ts)
when unset:

| Where | Name |
| --- | --- |
| Variables | `BASE_URL` |
| Secrets | `TEST_USERNAME`, `TEST_PASSWORD` |

## Notes on the environment

- The UI is Vietnamese: the login button reads "Đăng nhập", the header greets
  "Xin chào, &lt;name&gt;", and logout is "Đăng xuất".
- Only the `chromium` project is enabled; `firefox` and `webkit` are present but
  commented out in [playwright.config.ts](playwright.config.ts).
- `LoginPage` still exposes the error-message helpers even though the happy-path
  test does not use them, so negative cases can be added without touching the
  page object.
