import { check, group, sleep } from 'k6';
import http from 'k6/http';

const BASE_URL = 'https://quickpizza.grafana.com';
const USERNAME = 'default';
const PASSWORD = '12345678';

export const options = {
  vus: 3,
  duration: '3s',
};

export default function () {
  let userLoggedIn = false;
  let authToken = null;

  group('User logging in', () => {
    const loginPayload = {
      username: USERNAME,
      password: PASSWORD,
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
      authToken = logInResponse.json('token');
      console.log(`user authenticated successfully: ${USERNAME}`);
    } else {
      console.error(
        `User failed to log in ${logInResponse.status} - ${logInResponse.body}`
      );
    }

    sleep(1);
  });
}
