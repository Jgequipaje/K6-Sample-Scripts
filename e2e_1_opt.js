import { check, group, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import http from 'k6/http';

const BASE_URL = 'https://quickpizza.grafana.com';

const authenticationRate = new Rate('authentication_rate'); // if passed considered as 1, if not 0 - for checks
const successfulOrders = new Counter('successful_orders'); // Count number of occurences

const configsObj = JSON.parse(open('./test-configs.json'));
const userTemplate = JSON.parse(open('./users.json'));

function getTestConfig() {
  const testType = __ENV.TEST_TYPE || 'smoke';
  const config = configsObj[testType];
  console.log(config);
  return config;
}

const selectedConfig = getTestConfig();

export const options = {
  cloud: {
    // Project: Default project
    projectID: 7684555,
    distribution: {
      'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 100 },
    },
    // Test runs with the same name groups test runs together.
    name: 'Test e2e optimized',
  },
  // Load, spike, soak, stress
  stages: selectedConfig.stages,
  thresholds: selectedConfig.thresholds,
};

export function setup() {
  const apiCheck = http.get(`${BASE_URL}/`);
  if (apiCheck.status === 0) {
    console.log('API is unreachable');
    throw new Error('API End Point not available');
  }

  const testConfig = {
    testStartTime: new Date().toISOString(),
  };

  return testConfig;
}

export default function (data) {
  let userLoggedIn = false;
  let orderCreated = false;
  let retrieveOrder = false;
  let authToken = null;
  let orderId = null;
  const customName = 'Jeppizza';

  group('User logging in', () => {
    const loginPayload = {
      username: userTemplate.username,
      password: userTemplate.password,
    };

    const params = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const logInResponse = http.post(
      `${BASE_URL}/api/users/token/login`,
      JSON.stringify(loginPayload),
      params
    );

    userLoggedIn = check(logInResponse, {
      'response code was 200': (res) => res.status == 200,
      'login response contains token': (res) => res.json('token') !== undefined,
      'token is valid string': (res) => res.json('token').length > 4,
    });

    console.log(userLoggedIn);

    if (userLoggedIn) {
      authenticationRate.add(1);
      authToken = logInResponse.json('token');
      console.log(`user authenticated successfully: ${userTemplate.password}`);
    } else {
      authenticationRate.add(0);
      console.error(
        `User failed to log in ${logInResponse.status} - ${logInResponse.body}`
      );
    }

    sleep(1);
  });

  group('Order Management', () => {
    const params = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    };

    const orderPayLoad = {
      maxCaloriesPerSlice: 1000,
      mustBeVegetarian: true,
      excludedIngredients: [],
      excludedTools: ['Pizza cutter'],
      maxNumberOfToppings: 9,
      minNumberOfToppings: 2,
      customName: customName,
    };

    const orderResponse = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify(orderPayLoad),
      params
    );

    orderCreated = check(orderResponse, {
      'api response is 200': (res) => res.status == '200',
      'order response should have id': (res) =>
        res.json('pizza.id') !== undefined,
      'order name should be equal to custom name': (res) =>
        res.json('pizza.name') === orderPayLoad.customName,
    });

    if (orderCreated) {
      successfulOrders.add(1);
      orderId = orderResponse.json('pizza.id');
      console.log(`Order is successfully created: ${orderId}`);
    } else {
      console.error(
        `❌ Order creation failed: ${orderResponse.status} - ${orderResponse.body}`
      );
      return;
    }
    sleep(0.5);
  });

  group('Retrieve Order', () => {
    const params = {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    };

    const retrieveOrderResponse = http.get(
      `${BASE_URL}/api/pizza/${orderId}`,
      params
    );

    retrieveOrder = check(retrieveOrderResponse, {
      'retrieve order response is 200': (res) => res.status == '200',
      'order id is the same': (res) => res.json('id') === orderId,
      'order name matches': (res) => res.json('name') === customName,
    });

    if (retrieveOrder) {
      console.log(`orderId retrieved successfully: ${orderId}`);
    }
  });
}

export function tearDown(data) {}
