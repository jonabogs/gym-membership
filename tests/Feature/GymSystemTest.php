<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GymSystemTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_log_in_and_fetch_dashboard(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/api/login', [
            'email' => 'admin@gym.local',
            'password' => 'password123',
        ])->assertOk();

        $this->get('/api/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'cards' => ['total_members', 'active_members', 'expired_memberships', 'todays_checkins', 'monthly_revenue', 'new_members_this_month'],
            ]);
    }

    public function test_observer_cannot_create_plan(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/api/login', [
            'email' => 'observer@gym.local',
            'password' => 'password123',
        ])->assertOk();

        $this->post('/api/plans', [
            'plan_code' => 'NEWP',
            'name' => 'New Plan',
            'price' => 1000,
            'duration_days' => 30,
        ])->assertForbidden();
    }

    public function test_observer_cannot_access_payments_or_attendance_modules(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/api/login', [
            'email' => 'observer@gym.local',
            'password' => 'password123',
        ])->assertOk();

        $this->get('/api/payments')->assertForbidden();
        $this->get('/api/attendance')->assertForbidden();
    }

    public function test_observer_cannot_delete_members(): void
    {
        $this->seed(DatabaseSeeder::class);
        $memberId = \App\Models\Member::query()->value('id');

        $this->post('/api/login', [
            'email' => 'observer@gym.local',
            'password' => 'password123',
        ])->assertOk();

        $this->delete("/api/members/{$memberId}")->assertForbidden();
    }
}
