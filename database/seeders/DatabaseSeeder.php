<?php

namespace Database\Seeders;

use App\Models\Attendance;
use App\Models\Member;
use App\Models\Payment;
use App\Models\Permission;
use App\Models\Plan;
use App\Models\Role;
use App\Models\Setting;
use App\Models\Trainer;
use App\Models\User;
use App\Notifications\SystemNotification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = collect([
            ['name' => 'manage_users', 'label' => 'Manage Users', 'group' => 'users'],
            ['name' => 'manage_members', 'label' => 'Manage Members', 'group' => 'members'],
            ['name' => 'view_members', 'label' => 'View Members', 'group' => 'members'],
            ['name' => 'manage_plans', 'label' => 'Manage Plans', 'group' => 'plans'],
            ['name' => 'manage_payments', 'label' => 'Manage Payments', 'group' => 'payments'],
            ['name' => 'view_payments', 'label' => 'View Payments', 'group' => 'payments'],
            ['name' => 'manage_trainers', 'label' => 'Manage Trainers', 'group' => 'trainers'],
            ['name' => 'manage_settings', 'label' => 'Manage Settings', 'group' => 'settings'],
            ['name' => 'manage_attendance', 'label' => 'Manage Attendance', 'group' => 'attendance'],
            ['name' => 'view_attendance', 'label' => 'View Attendance', 'group' => 'attendance'],
            ['name' => 'view_reports', 'label' => 'View Reports', 'group' => 'reports'],
        ])->map(fn (array $permission) => Permission::updateOrCreate(['name' => $permission['name']], $permission));

        $adminRole = Role::updateOrCreate(['name' => 'admin'], ['label' => 'Admin', 'description' => 'Full system access']);
        $staffRole = Role::updateOrCreate(['name' => 'staff'], ['label' => 'Staff', 'description' => 'Reception and operations']);
        $observerRole = Role::updateOrCreate(['name' => 'observer'], ['label' => 'Observer', 'description' => 'Read only']);

        $adminRole->permissions()->sync($permissions->pluck('id'));
        $staffRole->permissions()->sync($permissions->whereIn('name', [
            'manage_members',
            'view_members',
            'manage_payments',
            'view_payments',
            'manage_attendance',
            'view_attendance',
            'view_reports',
        ])->pluck('id'));
        $observerRole->permissions()->sync($permissions->whereIn('name', [
            'view_members',
            'view_reports',
        ])->pluck('id'));

        $admin = User::updateOrCreate(
            ['email' => 'admin@gym.local'],
            ['role_id' => $adminRole->id, 'name' => 'Admin User', 'phone' => '09170000001', 'password' => 'password123']
        );
        $staff = User::updateOrCreate(
            ['email' => 'staff@gym.local'],
            ['role_id' => $staffRole->id, 'name' => 'Reception Staff', 'phone' => '09170000002', 'password' => 'password123']
        );
        $observer = User::updateOrCreate(
            ['email' => 'observer@gym.local'],
            ['role_id' => $observerRole->id, 'name' => 'Observer Account', 'phone' => '09170000003', 'password' => 'password123']
        );

        $plans = collect([
            ['plan_code' => 'DAY', 'name' => 'Daily Pass', 'price' => 250, 'duration_days' => 1, 'description' => 'One-day full gym access', 'perks' => ['Gym floor', 'Locker access'], 'theme_color' => '#ef4444'],
            ['plan_code' => 'MON', 'name' => 'Monthly Plan', 'price' => 1800, 'duration_days' => 30, 'description' => 'Most popular monthly membership', 'perks' => ['Unlimited visits', 'Free assessment'], 'theme_color' => '#3b82f6'],
            ['plan_code' => 'QTR', 'name' => '3 Months Plan', 'price' => 4800, 'duration_days' => 90, 'description' => 'Quarterly membership with savings', 'perks' => ['Unlimited visits', 'Body scan'], 'theme_color' => '#14b8a6'],
            ['plan_code' => 'ANN', 'name' => 'Annual Plan', 'price' => 16800, 'duration_days' => 365, 'description' => 'Best value premium membership', 'perks' => ['Unlimited visits', 'Priority support', '2 PT sessions'], 'theme_color' => '#f59e0b'],
            ['plan_code' => 'PTP', 'name' => 'Personal Training Package', 'price' => 6500, 'duration_days' => 30, 'description' => 'Plan plus focused training package', 'perks' => ['8 PT sessions', 'Nutrition guide'], 'theme_color' => '#8b5cf6'],
        ])->map(fn (array $plan) => Plan::updateOrCreate(['plan_code' => $plan['plan_code']], $plan));

        $trainers = collect([
            ['full_name' => 'Alicia Reyes', 'email' => 'alicia@gym.local', 'contact_number' => '09181234567', 'specialty' => 'Strength & Conditioning', 'bio' => 'Helps members build strength safely.', 'monthly_rate' => 42000, 'status' => 'active', 'hire_date' => now()->subYears(2)->toDateString()],
            ['full_name' => 'Marco Santos', 'email' => 'marco@gym.local', 'contact_number' => '09182345678', 'specialty' => 'Weight Loss Coaching', 'bio' => 'Focused on sustainable fat-loss programs.', 'monthly_rate' => 39000, 'status' => 'active', 'hire_date' => now()->subYear()->toDateString()],
        ])->map(fn (array $trainer) => Trainer::updateOrCreate(['email' => $trainer['email']], $trainer));

        if (Member::count() < 12) {
            for ($i = 1; $i <= 18; $i++) {
                $plan = $plans[$i % $plans->count()];
                $start = Carbon::now()->subDays($i * 3);
                $member = Member::create([
                    'full_name' => "Member {$i}",
                    'gender' => $i % 2 === 0 ? 'Female' : 'Male',
                    'age' => 20 + $i,
                    'contact_number' => '0917'.str_pad((string) (1000000 + $i), 7, '0', STR_PAD_LEFT),
                    'email' => "member{$i}@gym.local",
                    'address' => "City Block {$i}",
                    'emergency_contact' => 'Emergency '.($i + 1),
                    'plan_id' => $plan->id,
                    'trainer_id' => $trainers[$i % $trainers->count()]->id,
                    'start_date' => $start->toDateString(),
                    'expiration_date' => $start->copy()->addDays($plan->duration_days)->toDateString(),
                    'status' => $start->copy()->addDays($plan->duration_days)->isPast() ? 'expired' : 'active',
                    'notes' => 'Seeded demo member.',
                ]);

                Payment::create([
                    'member_id' => $member->id,
                    'plan_id' => $plan->id,
                    'user_id' => $staff->id,
                    'amount' => $plan->price,
                    'payment_date' => $start->toDateString(),
                    'method' => ['Cash', 'GCash', 'Card'][$i % 3],
                    'status' => 'paid',
                    'notes' => 'Initial membership payment.',
                ]);

                if ($i % 4 !== 0) {
                    Attendance::create([
                        'member_id' => $member->id,
                        'recorded_by' => $staff->id,
                        'attendance_date' => Carbon::today()->subDays($i % 6)->toDateString(),
                        'time_in' => Carbon::today()->subDays($i % 6)->setTime(6 + ($i % 8), 15),
                        'check_in_method' => $i % 2 === 0 ? 'qr' : 'manual',
                        'status' => 'present',
                    ]);
                }
            }
        }

        Setting::updateOrCreate(['key' => 'app_name'], ['value' => 'Gym Membership Management System', 'type' => 'string']);
        Setting::updateOrCreate(['key' => 'gym_email'], ['value' => 'hello@gym.local', 'type' => 'string']);
        Setting::updateOrCreate(['key' => 'smtp_status'], ['value' => 'configured in .env', 'type' => 'string']);

        $admin->notify(new SystemNotification('Daily Snapshot Ready', 'Revenue, attendance, and expiry insights are available in the reports module.'));
        $staff->notify(new SystemNotification('Membership Expiring Soon', 'Three memberships expire within the next 7 days.'));
        $observer->notify(new SystemNotification('Observer Access Enabled', 'You can review dashboards, members, attendance, and reports.'));
    }
}
