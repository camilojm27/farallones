on the laravel side just create the API route and copy this file

`php artisan install:api`

```

<?php

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;

Route::group(['middleware' => 'auth:sanctum'], function () {

    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::post('/logout', function (Request $request) {
        $request->user()->currentAccessToken()->delete();
        return response()->noContent();
    });

    Route::post('/refresh-token', function (Request $request) {
        $user = $request->user();
        $currentToken = $user->currentAccessToken();
        $tokenName = $currentToken->name;

        // Revocar el token actual
        $currentToken->delete();

        // Crear un nuevo token con el mismo nombre
        $newToken = $user->createToken($tokenName);

        return response()->json(['token' => $newToken->plainTextToken]);
    });
});

Route::post('/login', function (Request $request) {
    $request->validate([
        'email' => 'required|email',
        'password' => 'required',
        'device_name' => 'required',
    ]);

    $user = User::where('email', $request->email)->first();

    if (!$user || !Hash::check($request->password, $user->password)) {
        throw ValidationException::withMessages([
            'email' => ['The provided credentials are incorrect.'],
        ]);
    }

    return response()->json([
        'token' => $user->createToken($request->device_name)->plainTextToken,
    ]);
});

Route::post('/register', function (Request $request) {
    $request->validate([
        'name' => 'required|string|max:255',
        'email' => 'required|email|unique:users,email',
        'password' => 'required|string|min:8|confirmed',
        'device_name' => 'required',
    ]);

    $user = User::create([
        'name' => $request->name,
        'email' => $request->email,
        'password' => Hash::make($request->password),
    ]);

    return response()->json([
        'token' => $user->createToken($request->device_name)->plainTextToken,
    ]);
});
```

### API

Set `EXPO_PUBLIC_API_URL` to the backend API base, including `/api/v1`.
The client also accepts an origin or legacy `/api` base and adds `/api/v1`.
`EXPO_PUBLIC_BACKEND_URL` remains supported as a fallback. Restart Expo after
changing environment variables. Incompatible API changes open `/api/v2`;
existing `/api/v1` contracts remain stable.


### Deep links

Shared links use `https://farallones.vestigio.tech/c/{slug}`, `/e/{slug}` and
`/invite/{code}`. The `farallones://` scheme supports the same routes, including
builds without an Apple Developer team. HTTPS links on iOS require a signed
build with `APPLE_TEAM_ID` and the Associated Domains capability. Set the same
team ID in the backend's deep-link configuration.

For local Android builds, the signing plugin uses your personal
`~/.android/debug.keystore` (or `ANDROID_DEBUG_KEYSTORE`), instead of trusting
the shared Expo template key. Create a personal Android debug keystore with
Android Studio if it does not exist. Publish its SHA-256 fingerprint in the
backend's `ANDROID_SHA256_FINGERPRINTS`. Keep the private keystore out of git;
only its public fingerprint belongs on the server. EAS uses its own signing
credentials and skips this local plugin.

After changing native link configuration run:

```bash
yarn expo prebuild --no-install --no-clean
yarn android
# Or on iOS:
yarn ios
```

The dev client loads the most recently opened Metro project. For a cold-start
test independent of Metro, use a Release simulator build. Test links both
while signed in and through login, including invalid or expired invites.
