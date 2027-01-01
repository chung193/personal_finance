<?php

namespace Tests\Feature;

use App\Infrastructure\Persistence\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class AuthLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_reset_revokes_existing_sessions(): void
    {
        $user = User::create(['name' => 'Owner', 'email' => 'owner@example.com', 'password' => 'initial-password']);
        $user->createToken('android');
        $this->postJson('/api/v1/reset-password', [
            'email' => $user->email,
            'token' => Password::createToken($user),
            'password' => 'replacement-password',
            'password_confirmation' => 'replacement-password',
        ])->assertOk();

        $this->assertTrue(Hash::check('replacement-password', $user->refresh()->password));
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_user_can_login_and_receive_a_sanctum_token(): void
    {
        $user = User::create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => Hash::make('correct-password'),
        ]);

        $response = $this->postJson('/api/v1/login', [
            'email' => 'test@example.com',
            'password' => 'correct-password',
        ]);

        $response
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.show_tour', true)
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.email', 'test@example.com');

        $this->postJson('/api/v1/login', ['email' => $user->email, 'password' => 'correct-password'])
            ->assertOk()->assertJsonPath('data.show_tour', false);

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $user->id,
            'name' => 'web',
        ]);
    }

    private function googleCredentials(): \Closure
    {
        config(['services.google.client_id' => 'web.apps.googleusercontent.com']);
        $options = ['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA];
        $path = dirname(PHP_BINARY).'/extras/ssl/openssl.cnf';
        if (is_file($path)) {
            $options['config'] = $path;
        }
        $key = openssl_pkey_new($options);
        Http::preventStrayRequests();
        Http::fake(['https://www.googleapis.com/oauth2/v1/certs' => Http::response([
            'test-key' => openssl_pkey_get_details($key)['key'],
        ])]);

        return fn (array $claims = []) => ['credential' => JWT::encode($claims + [
            'iss' => 'https://accounts.google.com', 'aud' => 'web.apps.googleusercontent.com',
            'exp' => time() + 300, 'iat' => time(), 'sub' => '123456789',
            'email' => 'owner@example.com', 'email_verified' => true, 'name' => 'Owner',
        ], $key, 'RS256', 'test-key')];
    }

    public function test_google_user_gets_tour_once_per_platform(): void
    {
        $url = '/api/v1/login/google';
        $body = $this->googleCredentials()();
        $this->getJson($url)->assertOk()->assertJsonPath('data.client_id', 'web.apps.googleusercontent.com');
        $this->postJson($url, $body)->assertOk()->assertJsonPath('data.show_tour', true)
            ->assertJsonPath('data.user.type', 'user')->assertJsonPath('data.token_type', 'Bearer');
        $this->postJson($url, $body)->assertOk()->assertJsonPath('data.show_tour', false);
        $this->postJson($url, $body + ['platform' => 'android'])->assertOk()->assertJsonPath('data.show_tour', true);
        $this->postJson($url, $body + ['platform' => 'android'])->assertOk()->assertJsonPath('data.show_tour', false);
        $this->assertDatabaseCount('users', 1);
        Http::assertSentCount(1);
    }

    public function test_existing_account_requires_password_once_before_linking(): void
    {
        $url = '/api/v1/login/google';
        $user = User::create(['name' => 'Existing', 'email' => 'owner@example.com', 'password' => 'example-password']);
        $make = $this->googleCredentials();
        $body = $make();
        $this->postJson($url, $body)->assertConflict();
        $this->postJson($url, $body + ['password' => 'wrong'])->assertConflict();
        $this->assertNull($user->refresh()->google_sub);
        $this->postJson($url, $body + ['password' => 'example-password'])->assertOk()->assertJsonPath('data.user.id', $user->id);
        $this->postJson($url, $body)->assertOk()->assertJsonPath('data.user.id', $user->id);
        $this->postJson($url, $make(['sub' => '987654321']) + ['password' => 'example-password'])->assertUnprocessable();
        $this->assertDatabaseCount('users', 1);
    }

    public function test_invalid_google_identity_does_not_create_an_account(): void
    {
        $make = $this->googleCredentials();
        foreach ([['aud' => 'other'], ['email_verified' => false], ['iss' => 'other'], ['exp' => time() - 60]] as $claims) {
            $this->postJson('/api/v1/login/google', $make($claims))->assertUnauthorized();
        }
        $this->postJson('/api/v1/login/google', ['credential' => 'malformed'])->assertUnauthorized();
        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        User::create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => Hash::make('correct-password'),
        ]);

        $this->postJson('/api/v1/login', [
            'email' => 'test@example.com',
            'password' => 'wrong-password',
        ])
            ->assertUnauthorized()
            ->assertJsonPath('status', 'error');
    }
}
