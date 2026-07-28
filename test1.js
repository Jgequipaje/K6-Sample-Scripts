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
  // http.get('https://www.byjeff.dev/');
  sleep(1);
}

//http_req_duration -> Time taken for request + Time taken for response 300ms,
