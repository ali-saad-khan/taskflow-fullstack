<?php

return [
    // Requests per minute per IP for register and login. Raised only for the contract test run in CI.
    'auth_rate_limit' => (int) env('AUTH_RATE_LIMIT', 10),
];
