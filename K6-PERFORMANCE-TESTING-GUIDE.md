# 🚀 Complete k6 Performance Testing Guide

> A comprehensive guide to performance testing with k6, from setup to advanced scenarios

---

## 📑 Table of Contents

1. [Introduction](#introduction)
2. [Installation & Setup](#installation--setup)
3. [Core Concepts](#core-concepts)
4. [Metrics Deep Dive](#metrics-deep-dive)
5. [Test Types](#test-types)
6. [Writing Your First Test](#writing-your-first-test)
7. [Advanced Features](#advanced-features)
8. [Browser Testing](#browser-testing)
9. [Cloud Integration](#cloud-integration)
10. [Best Practices](#best-practices)
11. [Codebase Examples](#codebase-examples)

---

## 🎯 Introduction

k6 is a modern, developer-friendly load testing tool built for testing the performance and reliability of APIs, microservices, and websites. Written in Go, it uses JavaScript (ES6+) for test scripts.

### Why k6?

- ✅ **Developer-friendly**: Write tests in JavaScript
- ✅ **CLI-first**: Easy CI/CD integration
- ✅ **Performance**: Efficient resource usage
- ✅ **Cloud-ready**: Grafana Cloud integration
- ✅ **Browser support**: Test real user interactions

---

## 🛠️ Installation & Setup

### Windows Installation

**Option 1: Using Chocolatey**

```powershell
choco install k6
```

**Option 2: Using Winget**

```powershell
winget install k6 --source winget
```

**Option 3: Manual Download**

1. Download from [k6.io/downloads](https://k6.io/downloads)
2. Extract and add to PATH

### macOS Installation

```bash
brew install k6
```

### Linux Installation

**Debian/Ubuntu:**

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

### Verify Installation

```bash
k6 version
```

Expected output:

```
k6 v0.xx.x (go1.xx.x, windows/amd64)
```

---

## 📚 Core Concepts

### Virtual Users (VUs)

Virtual Users simulate concurrent users interacting with your system. Each VU runs your test script independently.

```javascript
export const options = {
  vus: 10, // 10 concurrent users
  duration: '30s', // for 30 seconds
};
```

### Stages

Stages allow you to ramp load up and down, simulating realistic traffic patterns.

```javascript
export const options = {
  stages: [
    { duration: '30s', target: 10 }, // Ramp up to 10 VUs
    { duration: '1m', target: 10 }, // Stay at 10 VUs
    { duration: '30s', target: 0 }, // Ramp down to 0
  ],
};
```

**See example:** [`test2.js`](./test2.js)

### Thresholds

Thresholds define pass/fail criteria for your tests.

```javascript
thresholds: {
  http_req_duration: ['p(95)<500'],     // 95% of requests < 500ms
  http_req_failed: ['rate<0.1'],        // Less than 10% failures
  checks: ['rate>0.9']                  // More than 90% checks pass
}
```

**See example:** [`test1.js`](./test1.js)

### Checks

Checks are like assertions - they validate responses but don't stop execution.

```javascript
check(response, {
  'status is 200': (r) => r.status === 200,
  'response time < 500ms': (r) => r.timings.duration < 500,
  'body contains text': (r) => r.body.includes('success'),
});
```

**See example:** [`test2.js`](./test2.js)

---

## 📊 Metrics Deep Dive

### Built-in Metrics

k6 automatically collects these metrics for every HTTP request:

| Metric                     | Description                                        | Type    |
| -------------------------- | -------------------------------------------------- | ------- |
| `http_req_duration`        | Total request time (sending + waiting + receiving) | Trend   |
| `http_req_blocked`         | Time waiting for available TCP connection          | Trend   |
| `http_req_connecting`      | Time establishing TCP connection                   | Trend   |
| `http_req_tls_handshaking` | Time for TLS handshake                             | Trend   |
| `http_req_sending`         | Time sending request                               | Trend   |
| `http_req_waiting`         | Time waiting for response (TTFB)                   | Trend   |
| `http_req_receiving`       | Time receiving response                            | Trend   |
| `http_req_failed`          | Rate of failed requests                            | Rate    |
| `http_reqs`                | Total number of requests                           | Counter |
| `iteration_duration`       | Time to complete one iteration                     | Trend   |
| `iterations`               | Total iterations completed                         | Counter |
| `vus`                      | Current number of active VUs                       | Gauge   |
| `vus_max`                  | Maximum VUs allocated                              | Gauge   |
| `data_received`            | Amount of data received                            | Counter |
| `data_sent`                | Amount of data sent                                | Counter |

### Custom Metrics

k6 provides 4 custom metric types:

#### 1. Counter - Cumulative Sum

Tracks a running total (only increases).

```javascript
import { Counter } from 'k6/metrics';
const errorCount = new Counter('custom_errors');

export default function () {
  errorCount.add(1); // Increment
}
```

**Use for:** Total errors, successful operations, items processed

**See example:** [`e2e_1.js`](./e2e_1.js) - `successful_orders`

#### 2. Gauge - Latest Value

Tracks the most recent value (like a speedometer).

```javascript
import { Gauge } from 'k6/metrics';
const activeConnections = new Gauge('active_connections');

export default function () {
  activeConnections.add(5); // Now shows 5
}
```

**Use for:** Current active users, memory usage, queue size

#### 3. Trend - Statistical Analysis

Tracks multiple values and calculates statistics (min, max, avg, percentiles).

```javascript
import { Trend } from 'k6/metrics';
const responseTime = new Trend('custom_response_time');

export default function () {
  const res = http.get('https://api.example.com');
  responseTime.add(res.timings.waiting); // Track server processing time
}
```

**Output:**

```
custom_response_time: avg=176ms min=100ms med=180ms max=250ms p(90)=235ms p(95)=242ms
```

**Use for:** Response times, processing durations, file sizes

**See example:** [`test2.js`](./test2.js) - `pizza_response_time`

#### 4. Rate - Success/Failure Ratio

Tracks percentage of true vs false values.

```javascript
import { Rate } from 'k6/metrics';
const successRate = new Rate('success_rate');

export default function () {
  const res = http.get('https://api.example.com');
  successRate.add(res.status === 200); // true or false
}
```

**Output:**

```
success_rate: 95.00%  (19 out of 20 were true)
```

**Use for:** Success rates, error rates, pass/fail ratios

**See example:** [`e2e_1.js`](./e2e_1.js) - `authentication_rate`

### HTTP Timing Breakdown

Understanding `response.timings`:

```
|--blocked--|--connecting--|--tls_handshaking--|--sending--|--waiting--|--receiving--|
                                                                  ↑
                                                    Server processing time (TTFB)
```

```javascript
const res = http.get('https://api.example.com');
console.log(res.timings.blocked); // DNS lookup + connection slot wait
console.log(res.timings.connecting); // TCP connection
console.log(res.timings.tls_handshaking); // SSL/TLS handshake
console.log(res.timings.sending); // Sending request
console.log(res.timings.waiting); // ⭐ Server processing (TTFB)
console.log(res.timings.receiving); // Downloading response
console.log(res.timings.duration); // Total time
```

---

## 🧪 Test Types

Different test types serve different purposes. Use the configurations in [`test-configs.json`](./test-configs.json).

### 1. Smoke Test 🔥

**Purpose:** Verify system works under minimal load

**Configuration:**

- **VUs:** 1-2
- **Duration:** 30s - 1m
- **Goal:** Catch basic errors before larger tests

```javascript
export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

**When to use:** Before every deployment, as a sanity check

---

### 2. Load Test 📈

**Purpose:** Test system under expected normal traffic

**Configuration:**

- **VUs:** 10-100 (based on expected traffic)
- **Duration:** 5-15 minutes
- **Goal:** Validate performance under typical conditions

```javascript
export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up
    { duration: '5m', target: 10 }, // Stay at load
    { duration: '2m', target: 0 }, // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<400'],
    http_req_failed: ['rate<0.05'],
  },
};
```

**When to use:** Regular performance validation, baseline establishment

**See example:** [`test2.js`](./test2.js)

---

### 3. Stress Test 💪

**Purpose:** Find the breaking point of your system

**Configuration:**

- **VUs:** Gradually increase to 100-500+
- **Duration:** 10-20 minutes
- **Goal:** Identify maximum capacity and failure modes

```javascript
export const options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '5m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.1'],
  },
};
```

**When to use:** Capacity planning, finding bottlenecks

---

### 4. Spike Test ⚡

**Purpose:** Test system resilience to sudden traffic surges

**Configuration:**

- **VUs:** Sudden jump (5 → 100)
- **Duration:** 5-10 minutes
- **Goal:** Validate auto-scaling, error handling

```javascript
export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '1m', target: 100 }, // Sudden spike!
    { duration: '10s', target: 5 },
    { duration: '3m', target: 5 },
    { duration: '10s', target: 0 },
  ],
};
```

**When to use:** Testing auto-scaling, flash sale scenarios

---

### 5. Soak Test ⏱️

**Purpose:** Find memory leaks and degradation over time

**Configuration:**

- **VUs:** Moderate (20-50)
- **Duration:** 1-24 hours
- **Goal:** Identify resource leaks, gradual degradation

```javascript
export const options = {
  stages: [
    { duration: '2m', target: 20 },
    { duration: '3h', target: 20 }, // Extended duration
    { duration: '2m', target: 0 },
  ],
};
```

**When to use:** Before major releases, stability validation

---

## ✍️ Writing Your First Test

### Basic HTTP GET Test

**File:** `test1.js`

```javascript
import { sleep } from 'k6';
import http from 'k6/http';

export const options = {
  vus: 3,
  duration: '10s',
  thresholds: {
    http_req_duration: ['p(95)<100'],
    http_req_failed: ['rate<0.5'],
  },
};

export default function () {
  http.get('https://quickpizza.grafana.com/');
  sleep(1); // Think time between requests
}
```

**Run it:**

```bash
k6 run test1.js
```

### Understanding the Output

```
scenarios: (100.00%) 1 scenario, 3 max VUs, 40s max duration
default: 3 looping VUs for 10s

✓ http_req_duration..............: avg=225ms min=216ms med=229ms max=231ms p(95)=231ms
✓ http_req_failed................: 0.00%  ✓ 0   ✗ 24
  http_reqs......................: 24     2.31/s
  iteration_duration.............: avg=1.29s min=1.21s med=1.22s max=1.76s
  iterations.....................: 24     2.31/s
  vus............................: 3      min=3  max=3
```

**Key metrics:**

- ✓ = Threshold passed
- ✗ = Threshold failed
- `p(95)` = 95th percentile (95% of requests were faster than this)
- `http_reqs` = Total requests made
- `iterations` = How many times the default function ran

---

## 🚀 Advanced Features

### Groups

Organize related requests and get separate metrics for each group.

```javascript
import { group } from 'k6';

export default function () {
  group('User Login', () => {
    http.post('https://api.example.com/login', payload);
  });

  group('Browse Products', () => {
    http.get('https://api.example.com/products');
  });
}
```

**See example:** [`e2e.js`](./e2e.js)

### Tags

Label requests for filtering and analysis.

```javascript
http.get('https://api.example.com/users', {
  tags: { name: 'api', endpoint: 'users' }
});

// Set thresholds for tagged requests
thresholds: {
  'http_req_duration{name:api}': ['p(95)<500']
}
```

**See example:** [`test2.js`](./test2.js) - API endpoint tagging

### Data Parameterization

Load test data from external files.

**users.json:**

```json
{
  "username": "default",
  "password": "12345678"
}
```

**In your test:**

```javascript
import { SharedArray } from 'k6/data';
import { readFileSync } from 'fs';

const users = JSON.parse(readFileSync('./users.json'));

export default function () {
  const payload = {
    username: users.username,
    password: users.password,
  };
  http.post('https://api.example.com/login', JSON.stringify(payload));
}
```

**See example:** [`users.json`](./users.json) used in [`e2e.js`](./e2e.js)

### Scenarios

Run multiple test scenarios simultaneously.

```javascript
export const options = {
  scenarios: {
    ui_test: {
      executor: 'shared-iterations',
      exec: 'browserTest',
      vus: 2,
      iterations: 4,
    },
    api_stress: {
      executor: 'constant-vus',
      exec: 'apiTest',
      vus: 10,
      duration: '1m',
    },
  },
};

export function browserTest() {
  // Browser testing logic
}

export function apiTest() {
  // API testing logic
}
```

**See example:** [`browserTest.js`](./browserTest.js)

### Executors

Control how VUs and iterations are scheduled.

| Executor                | Description                             | Use Case                     |
| ----------------------- | --------------------------------------- | ---------------------------- |
| `shared-iterations`     | Fixed total iterations shared among VUs | Exact number of test runs    |
| `per-vu-iterations`     | Each VU runs fixed iterations           | Guaranteed iterations per VU |
| `constant-vus`          | Fixed number of VUs for duration        | Steady load                  |
| `ramping-vus`           | Gradually increase/decrease VUs         | Load/stress tests            |
| `constant-arrival-rate` | Fixed request rate                      | Throughput testing           |
| `ramping-arrival-rate`  | Gradually change request rate           | Gradual load increase        |

**Example:**

```javascript
scenarios: {
  constant_load: {
    executor: 'constant-vus',
    vus: 10,
    duration: '5m'
  }
}
```

---

## 🌐 Browser Testing

k6 supports browser automation for testing real user interactions.

### Setup

Browser testing requires Chromium. k6 will download it automatically on first run.

### Basic Browser Test

```javascript
import { browser } from 'k6/browser';
import { check } from 'k6';

export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      options: {
        browser: {
          type: 'chromium',
          headless: false, // Set to true for CI/CD
        },
      },
    },
  },
};

export default async function () {
  const page = await browser.newPage();

  await page.goto('https://example.com');
  await page.locator('#username').fill('testuser');
  await page.locator('#password').fill('password123');
  await page.locator('button[type="submit"]').click();

  await page.waitForSelector('.success-message');

  const successText = await page.locator('.success-message').textContent();

  check(successText, {
    'login successful': (text) => text.includes('Welcome'),
  });

  await page.close();
}
```

**See example:** [`browserTest.js`](./browserTest.js)

### Browser Selectors

k6 supports multiple selector strategies:

```javascript
// CSS Selector
await page.locator('.login-button').click();

// XPath
await page.locator("//button[text()='Login']").click();

// Playwright-style
await page.getByRole('button', { name: 'Login' }).click();
await page.getByPlaceholder('Username').fill('user');
await page.getByText('Welcome').isVisible();
```

### Combining Browser + API Tests

Test both frontend and backend simultaneously:

```javascript
export const options = {
  scenarios: {
    ui: {
      executor: 'shared-iterations',
      exec: 'browserTest',
      vus: 2,
      iterations: 4,
    },
    api: {
      executor: 'constant-vus',
      exec: 'apiTest',
      vus: 10,
      duration: '1m',
    },
  },
};

export async function browserTest() {
  // Browser automation
}

export function apiTest() {
  // API load testing
}
```

**See example:** [`browserTest.js`](./browserTest.js) - Combined UI + API testing

---

## ☁️ Cloud Integration

### Grafana Cloud k6

Run tests from multiple geographic locations and get detailed analytics.

### Setup

1. Create account at [app.k6.io](https://app.k6.io)
2. Get your API token
3. Login via CLI:

```bash
k6 cloud login
```

Enter your stack (e.g., `yourcompany`) and paste your token.

### Running Cloud Tests

Add cloud configuration to your test:

```javascript
export const options = {
  cloud: {
    projectID: 7676131,
    name: 'My Performance Test',
    distribution: {
      'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 50 },
      'amazon:eu:dublin': { loadZone: 'amazon:eu:dublin', percent: 50 },
    },
  },
  stages: [{ duration: '5m', target: 100 }],
};
```

**Run in cloud:**

```bash
k6 cloud test.js
```

**See example:** [`e2e_1.js`](./e2e_1.js) - Cloud configuration

### Cloud Benefits

- 🌍 **Multi-region testing**: Test from 15+ locations worldwide
- 📊 **Advanced analytics**: Detailed performance insights
- 👥 **Team collaboration**: Share results with your team
- 🔄 **CI/CD integration**: Automated performance testing
- 📈 **Trend analysis**: Track performance over time

---

## 💡 Best Practices

### 1. Start Small

Always run a smoke test before larger tests:

```bash
k6 run --vus 1 --duration 30s test.js
```

### 2. Use Realistic Think Time

Add `sleep()` to simulate real user behavior:

```javascript
import { sleep } from 'k6';

export default function () {
  http.get('https://api.example.com/products');
  sleep(Math.random() * 3 + 1); // 1-4 seconds
  http.get('https://api.example.com/cart');
  sleep(2);
}
```

### 3. Set Meaningful Thresholds

Base thresholds on business requirements:

```javascript
thresholds: {
  http_req_duration: ['p(95)<500'],      // 95% under 500ms
  http_req_failed: ['rate<0.01'],        // Less than 1% errors
  'http_req_duration{name:api}': ['p(99)<1000']  // Critical API
}
```

### 4. Use Groups for Organization

```javascript
group('User Journey', () => {
  group('Login', () => {
    /* ... */
  });
  group('Browse', () => {
    /* ... */
  });
  group('Checkout', () => {
    /* ... */
  });
});
```

### 5. Monitor Custom Metrics

Track business-specific metrics:

```javascript
import { Counter, Rate } from 'k6/metrics';

const successfulOrders = new Counter('successful_orders');
const authRate = new Rate('authentication_rate');

// Use in thresholds
thresholds: {
  successful_orders: ['count>100'],
  authentication_rate: ['rate>0.95']
}
```

**See example:** [`e2e_1.js`](./e2e_1.js)

### 6. Handle Dynamic Data

Extract and reuse dynamic values (tokens, IDs):

```javascript
export default function () {
  // Login and get token
  const loginRes = http.post('https://api.example.com/login', payload);
  const token = loginRes.json('token');

  // Use token in subsequent requests
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  http.get('https://api.example.com/profile', params);
}
```

**See example:** [`e2e_1.js`](./e2e_1.js) - Token handling

### 7. Validate Responses

Always check responses, not just status codes:

```javascript
check(response, {
  'status is 200': (r) => r.status === 200,
  'response has data': (r) => r.json('data') !== undefined,
  'data is not empty': (r) => r.json('data').length > 0,
  'response time OK': (r) => r.timings.duration < 500,
});
```

### 8. Use Environment Variables

Keep sensitive data out of scripts:

```javascript
const BASE_URL = __ENV.BASE_URL || 'https://api.example.com';
const API_KEY = __ENV.API_KEY;

export default function () {
  http.get(`${BASE_URL}/data`, {
    headers: { 'X-API-Key': API_KEY },
  });
}
```

**Run with:**

```bash
k6 run -e BASE_URL=https://staging.api.com -e API_KEY=secret test.js
```

### 9. Ramp Load Gradually

Avoid shocking your system:

```javascript
stages: [
  { duration: '2m', target: 10 }, // Gradual ramp
  { duration: '5m', target: 10 }, // Sustained load
  { duration: '2m', target: 0 }, // Cool down
];
```

### 10. Test in Non-Production First

Always test in staging/QA environments before production testing.

---

## 📁 Codebase Examples

### Example 1: Simple Load Test

**File:** [`test1.js`](./test1.js)

Basic load test with 3 VUs for 10 seconds. Demonstrates:

- Simple HTTP GET requests
- Basic thresholds
- Sleep for think time

**Run:**

```bash
k6 run test1.js
```

---

### Example 2: Advanced Load Test with Custom Metrics

**File:** [`test2.js`](./test2.js)

Demonstrates:

- Ramping stages (2 → 5 → 0 VUs)
- Custom Trend metrics (`pizza_response_time`, `pizza_request_time`)
- Response validation with checks
- Tagged requests for API endpoints
- Tracking specific timing phases (`response.timings.waiting`)

**Key Features:**

```javascript
const pizzaResponseTime = new Trend('pizza_response_time');
pizzaResponseTime.add(response.timings.waiting); // Track TTFB
```

**Run:**

```bash
k6 run test2.js
```

---

### Example 3: E2E Authentication Flow

**File:** [`e2e.js`](./e2e.js)

Demonstrates:

- User authentication flow
- POST requests with JSON payload
- Token extraction from response
- Groups for organizing test steps
- Response validation

**Key Features:**

```javascript
group('User logging in', () => {
  const logInResponse = http.post(url, JSON.stringify(payload), params);
  const token = logInResponse.json('token');
});
```

**Run:**

```bash
k6 run e2e.js
```

---

### Example 4: Complete E2E with Custom Metrics

**File:** [`e2e_1.js`](./e2e_1.js)

Full end-to-end test demonstrating:

- Multi-stage load pattern
- Custom Rate metric (`authentication_rate`)
- Custom Counter metric (`successful_orders`)
- Complete user journey (login → create order → retrieve order)
- Cloud configuration for Grafana Cloud
- Group-specific thresholds
- Dynamic data handling (tokens, order IDs)

**Key Features:**

```javascript
const authenticationRate = new Rate('authentication_rate');
const successfulOrders = new Counter('successful_orders');

thresholds: {
  'group_duration{group:::Order Management}': ['p(95)<550'],
  authentication_rate: ['rate>0.9'],
  successful_orders: ['count>5']
}
```

**Run locally:**

```bash
k6 run e2e_1.js
```

**Run in cloud:**

```bash
k6 cloud e2e_1.js
```

---

### Example 5: Browser + API Combined Testing

**File:** [`browserTest.js`](./browserTest.js)

Demonstrates:

- Multiple scenarios running simultaneously
- Browser automation with Chromium
- Playwright-style selectors
- Combined UI and API load testing
- Browser-specific checks

**Key Features:**

```javascript
scenarios: {
  ui: {
    executor: 'shared-iterations',
    exec: 'browserTest',
    vus: 2,
    iterations: 4
  },
  backEndStress: {
    executor: 'constant-vus',
    exec: 'backEndStress',
    vus: 10,
    duration: '1m'
  }
}
```

**Run:**

```bash
k6 run browserTest.js
```

---

### Example 6: Test Configuration Management

**File:** [`test-configs.json`](./test-configs.json)

Centralized test configurations for different test types:

- Smoke test
- Load test
- Stress test
- Spike test
- Soak test

**Usage:**

```javascript
import { readFileSync } from 'fs';

const testType = __ENV.TEST_TYPE || 'smoke';
const configs = JSON.parse(readFileSync('./test-configs.json'));
export const options = configs[testType];
```

**Run:**

```bash
k6 run -e TEST_TYPE=load mytest.js
k6 run -e TEST_TYPE=stress mytest.js
```

---

## 🔧 Troubleshooting

### Common Errors

#### 1. `ReferenceError: response is not defined`

**Problem:** Using a variable that doesn't exist.

**Solution:** Capture the response:

```javascript
const response = http.get('https://api.example.com');
check(response, {
  /* ... */
});
```

#### 2. `thresholds on metrics have been crossed`

**Problem:** Performance doesn't meet your thresholds.

**Solution:**

- Investigate slow endpoints
- Adjust thresholds if they're too strict
- Optimize your application

#### 3. `Authentication failed` (Cloud)

**Problem:** Invalid token or stack URL.

**Solution:**

```bash
k6 cloud login
# Enter just the stack slug: yourcompany
# Not the full URL: https://yourcompany.grafana.net/a/k6-app/...
```

#### 4. Checks not appearing in output

**Problem:** k6 only shows failed checks by default.

**Solution:**

- Run with `--verbose` flag: `k6 run --verbose test.js`
- Add console logging:

```javascript
const result = check(response, {
  /* ... */
});
console.log('Check passed:', result);
```

#### 5. Browser test not working

**Problem:** Chromium not installed or headless mode issues.

**Solution:**

- Let k6 download Chromium on first run
- Set `headless: true` for CI/CD environments
- Check browser logs: `console.log()` in browser context

---

## 📚 Additional Resources

### Official Documentation

- [k6 Documentation](https://k6.io/docs/)
- [k6 Examples](https://k6.io/docs/examples/)
- [Grafana Cloud k6](https://grafana.com/docs/grafana-cloud/k6/)

### Community

- [k6 Community Forum](https://community.grafana.com/c/grafana-k6/)
- [k6 GitHub](https://github.com/grafana/k6)
- [k6 Slack](https://k6.io/slack)

### Learning Resources

- [k6 Learn](https://k6.io/learn/)
- [Performance Testing Fundamentals](https://k6.io/docs/testing-guides/performance-testing-fundamentals/)
- [API Load Testing](https://k6.io/docs/testing-guides/api-load-testing/)

---

## 🎓 Quick Reference

### Common Commands

```bash
# Run a test
k6 run test.js

# Run with custom VUs and duration
k6 run --vus 10 --duration 30s test.js

# Run with environment variables
k6 run -e BASE_URL=https://api.example.com test.js

# Run in cloud
k6 cloud test.js

# Run with verbose output
k6 run --verbose test.js

# Export results to JSON
k6 run --out json=results.json test.js

# Run specific scenario
k6 run --scenario myScenario test.js
```

### Percentile Guide

| Percentile | Meaning                                      |
| ---------- | -------------------------------------------- |
| p(50)      | Median - 50% of requests were faster         |
| p(90)      | 90% of requests were faster                  |
| p(95)      | 95% of requests were faster (common SLA)     |
| p(99)      | 99% of requests were faster                  |
| p(99.9)    | 99.9% of requests were faster (tail latency) |

### Threshold Operators

```javascript
thresholds: {
  http_req_duration: ['p(95)<500'],      // Less than
  http_req_failed: ['rate<0.01'],        // Less than 1%
  checks: ['rate>0.95'],                 // Greater than 95%
  http_reqs: ['count>1000'],             // More than 1000 requests
  'http_req_duration{name:api}': ['avg<200']  // Average less than 200ms
}
```

---

## 🎯 Performance Testing Checklist

### Before Testing

- [ ] Define performance goals (response time, throughput, error rate)
- [ ] Identify critical user journeys
- [ ] Set up test environment (staging/QA)
- [ ] Prepare test data
- [ ] Run smoke test to verify basic functionality

### During Testing

- [ ] Start with low load and gradually increase
- [ ] Monitor system resources (CPU, memory, disk)
- [ ] Watch for error rates and response times
- [ ] Check application logs for errors
- [ ] Document any issues or bottlenecks

### After Testing

- [ ] Analyze results and identify bottlenecks
- [ ] Compare against baseline/previous tests
- [ ] Document findings and recommendations
- [ ] Share results with team
- [ ] Plan optimization work if needed

---

## 🚀 Next Steps

1. **Start Simple**: Run the basic examples in this codebase
2. **Customize**: Modify tests for your own APIs
3. **Expand**: Add custom metrics and thresholds
4. **Integrate**: Add k6 to your CI/CD pipeline
5. **Scale**: Use Grafana Cloud for distributed testing
6. **Monitor**: Set up continuous performance monitoring

---

## 📝 Test Template

Use this template to create new tests:

```javascript
import { check, group, sleep } from 'k6';
import http from 'k6/http';
import { Rate, Counter, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const successfulRequests = new Counter('successful_requests');
const customDuration = new Trend('custom_duration');

// Configuration
const BASE_URL = __ENV.BASE_URL || 'https://api.example.com';

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '3m', target: 10 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],
    errors: ['rate<0.1'],
    successful_requests: ['count>100'],
  },
};

export default function () {
  group('Test Group', () => {
    const response = http.get(`${BASE_URL}/endpoint`);

    const success = check(response, {
      'status is 200': (r) => r.status === 200,
      'response time OK': (r) => r.timings.duration < 500,
    });

    if (success) {
      successfulRequests.add(1);
      errorRate.add(0);
    } else {
      errorRate.add(1);
    }

    customDuration.add(response.timings.duration);
  });

  sleep(1);
}
```

---

## 🙏 Contributing

Found an issue or want to improve this guide? Contributions are welcome!

---

## 📄 License

This guide is provided as-is for educational purposes.

---

**Happy Performance Testing! 🚀**

_Last updated: 2024_
