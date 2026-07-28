import { check, sleep } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';
// Trend

const pizzaResponseTime = new Trend('pizza_response_time'); // Track response time
const pizzaRequestTime = new Trend('pizza_request_time'); // Track response time

export const options = {
  stages: [
    { duration: '4s', target: 2 }, // Ramp up to 2 VU's over 4 seconds
    { duration: '5s', target: 5 }, // Stay at 5 VU's for 5 seconds
    { duration: '3s', target: 0 }, // Ramp down to 0 VU's over 3 seconds
  ],

  thresholds: {
    http_req_duration: ['p(95)<400'],
    http_req_failed: ['rate<0.1'],
    checks: ['rate>0.9'], // More than 90% of checks should pass
    'http_req_duration{name: api}': ['p(95)<500'],
    'http_req_failed{name: api}': ['rate<0.1'],
    pizza_response_time: ['p(95)<200'],
    pizza_request_time: ['p(95)<200'],
  },
};

export default function () {
  const response = http.get('https://quickpizza.grafana.com/');

  pizzaResponseTime.add(response.timings.waiting);
  pizzaRequestTime.add(response.timings.sending);

  check(response, {
    'status is 200': (response) => response.status === 200,

    'page contains pizza': (response) => response.body.includes('pizza'),
  });

  http.get('https://quickpizza.grafana.com/api/pizza', {
    tags: { name: 'api' },
  });

  sleep(1);
}

//http_req_duration -> Time taken for request + Time taken for response 300ms,
